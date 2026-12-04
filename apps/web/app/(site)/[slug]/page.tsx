import type { Metadata } from 'next';
import { Contagem } from '@/components/Contagem';
import { ConfiraJogo } from '@/components/site/ConfiraJogo';
import { Consentimento } from '@/components/site/Consentimento';
import { PalpiteSorte } from '@/components/site/PalpiteSorte';
import { PortaIdade } from '@/components/site/PortaIdade';
import { AvisoBolaoNovo } from '@/components/site/AvisoBolaoNovo';
import { chavePublicaVapid } from '@/lib/avisos/ativo';
import { proximoEspecial } from '@/lib/inicio';
import { boloesBalcao } from '@/lib/balcao';
import { notFound } from 'next/navigation';
import { BotaoAdicionar, Carrinho, LinkRastreado, RegistrarVisita } from '@/components/site/SiteCliente';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtDataLonga, fmtHora, fmtHoraMin, fmtInt, fmtMoeda, NOME_MODALIDADE } from '@/lib/formato';
import { ehFundoSite, escolherPremiados, idDoPremio } from '@radar/core';
import { boloesDoSite, premiadosDaLoja, saiuAquiDaLoja, siteDoSlug, TEMAS, ultimosResultados, urlFachada, urlLogo, type TemaSite } from '@/lib/site';
import {
  boloesVisiveis,
  canaisDeVenda,
  conferivelNoSite,
  ehModalidade,
  estadoDaLoja,
  filtrarBoloesDoSite,
  formatarCnpj,
  linkComoChegar,
  linkWhatsapp,
  MODALIDADES,
  openingHoursSchema,
  textoHorarios,
  type ModalidadeSlug,
  type OrdemSite,
} from '@radar/core';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

const base = () => process.env.RADAR_SITE_URL?.replace(/\/$/, '') ?? '';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await siteDoSlug(fonteDeDados(), slug);
  if (!site) return { title: 'Lotérica não encontrada' };
  const l = site.loterica;
  const onde = `${l.bairro ? `${l.bairro}, ` : ''}${l.cidade}/${l.uf}`;
  const titulo = `Bolões da ${l.nome} · ${onde}`;
  const descricao = `Cotas de bolões oficiais CAIXA (Mega-Sena, Lotofácil, Quina e mais) à venda na ${l.nome}${site.endereco ? `, ${site.endereco}` : `, em ${onde}`}. Reserve pelo WhatsApp ou compre no site da CAIXA.`;
  return {
    title: { absolute: titulo },
    description: descricao,
    // com domínio próprio, o endereço canônico é ele (a busca do Google indexa um só)
    ...(site.dominio ? { metadataBase: new URL(`https://${site.dominio}`), alternates: { canonical: '/' } } : base() ? { metadataBase: new URL(base()), alternates: { canonical: `/${slug}` } } : {}),
    openGraph: { title: titulo, description: descricao, type: 'website', locale: 'pt_BR', siteName: l.nome, ...(urlLogo(site) ? { images: [urlLogo(site)!] } : {}) },
    // site em pausa fica fora da busca
    robots: site.publicado ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function SitePublico({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const site = await siteDoSlug(fonte, slug);
  if (!site) notFound();
  const l = site.loterica;
  if (!site.publicado) return <SiteEmPausa nome={l.nome} whatsapp={site.whatsapp} tema={site.tema} />;
  const temaAtivo: TemaSite = sp.tema && (TEMAS as string[]).includes(sp.tema) ? (sp.tema as TemaSite) : site.tema;
  const ordem: OrdemSite = sp.ordem === 'preco' || sp.ordem === 'restam' ? sp.ordem : 'concurso';
  const [todos, resultados, premiados, balcao, saiuAqui, chavePush] = await Promise.all([
    boloesDoSite(fonte, site).then((b) => boloesVisiveis(b, { mostrarBoloes: site.mostrarBoloes, ocultos: site.boloesOcultos })),
    ultimosResultados(fonte).catch(() => []),
    site.mostrarPremios === false ? Promise.resolve([]) : premiadosDaLoja(fonte, l.codigoCaixa, 50).then((x) => escolherPremiados(x, site.premiadosModo ?? 'auto')).catch(() => []),
    boloesBalcao(fonte, l.codigoCaixa, { soNoSite: true }).catch(() => []),
    saiuAquiDaLoja(fonte, l, site.saiuAquiDias).catch(() => []),
    site.avisosVisitantes && site.siteId !== null ? chavePublicaVapid().catch(() => null) : Promise.resolve(null),
  ]);
  const especial = proximoEspecial(fonte.agora());
  const canais = canaisDeVenda(site.formaVenda, !!site.whatsapp);
  const horarioTexto = textoHorarios(site.horarios) ?? site.horario;
  const estado = estadoDaLoja(site.horarios, fonte.agora());
  const logo = urlLogo(site);
  const fachada = site.fachadaEm ? urlFachada(site) : null;
  const horasSchema = openingHoursSchema(site.horarios);
  // resumo do topo: o que está à venda e o próximo fechamento de cotas
  const cotasLivres = todos.reduce((t, b) => t + b.disponiveis, 0);
  const menorCota = todos.length ? Math.min(...todos.map((b) => b.valorCota)) : null;
  const proximoFechamento = todos
    .map((b) => b.fechaEm)
    .filter((d): d is Date => !!d && d.getTime() > fonte.agora().getTime())
    .sort((a, b) => a.getTime() - b.getTime())[0];
  const opcoesPalpite: [ModalidadeSlug, string][] = (['mega-sena', 'lotofacil', 'quina', 'dupla-sena', 'dia-de-sorte', 'timemania', 'lotomania', 'mais-milionaria'] as ModalidadeSlug[])
    .filter(conferivelNoSite)
    .map((m) => [m, NOME_MODALIDADE[m] ?? m]);
  const boloes = filtrarBoloesDoSite(todos, { modalidade: sp.loteria && ehModalidade(sp.loteria) ? sp.loteria : null, valorMax: sp.ate ? Number(sp.ate) : null, ordem });
  const modalidades = [...new Set(todos.map((b) => b.modalidade))];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: l.nome,
    description: site.sobre ?? `Lotérica em ${l.cidade}/${l.uf} com bolões oficiais CAIXA.`,
    address: { '@type': 'PostalAddress', ...(site.endereco ? { streetAddress: site.endereco } : {}), addressLocality: l.cidade, addressRegion: l.uf, addressCountry: 'BR' },
    ...(site.whatsapp ? { telephone: `+${site.whatsapp}` } : {}),
    ...(horasSchema.length ? { openingHours: horasSchema } : site.horario ? { openingHours: site.horario } : {}),
    ...(logo && base() ? { logo: `${base()}${logo}` } : {}),
    ...(base() ? { url: `${base()}/${slug}` } : {}),
    ...(site.instagram ? { sameAs: [`https://www.instagram.com/${site.instagram}`] } : {}),
  };
  const zap = canais.whatsapp && site.whatsapp ? linkWhatsapp(site.whatsapp, `Olá, ${l.nome}! Quero saber dos bolões disponíveis.`) : null;
  return (
    <div className="site min-h-screen" data-tema={temaAtivo}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <RegistrarVisita slug={slug} />
      <PortaIdade slug={slug} nome={l.nome} />
      <Carrinho slug={slug} nome={l.nome} whatsapp={canais.whatsapp ? site.whatsapp : null}>
        {site.aviso ? (
          <div className="px-4 py-2.5 text-center text-sm font-medium" style={{ background: 'var(--s-destaque)', color: 'var(--s-destaque-texto)' }} role="note">
            {site.aviso}
          </div>
        ) : null}
        <div className="site-topo" data-fundo={fachada ? 'foto' : ehFundoSite(sp.fundo) ? sp.fundo : (site.fundo ?? 'liso')} style={fachada ? { backgroundImage: `linear-gradient(rgb(12 12 11 / 0.58), rgb(12 12 11 / 0.7)), url(${fachada})` } : undefined}>
        <header className="mx-auto max-w-5xl space-y-5 px-4 pb-6 pt-10 sm:pt-14">
          <div className="flex items-center gap-4">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt={`Logo da ${l.nome}`} className="size-16 shrink-0 rounded-xl object-contain" style={{ background: 'var(--s-cartao)', border: '1px solid var(--s-borda)' }} />
            ) : null}
            <div className="min-w-0">
              <h1 className="text-[28px] font-semibold leading-tight sm:text-[36px]">{l.nome}</h1>
              <p className="site-suave mt-1">
                {site.endereco ?? `${l.bairro ? `${l.bairro}, ` : ''}${l.cidade}/${l.uf}`}
                {horarioTexto ? ` · ${horarioTexto}` : ''}
              </p>
            </div>
          </div>
          {estado ? (
            <p>
              <span className="site-selo">
                <span className="inline-block size-2 rounded-full" style={{ background: estado.aberto ? '#16a34a' : '#a09f98' }} />
                {estado.texto}
              </span>
            </p>
          ) : null}
          {site.sobre ? <p className="max-w-2xl text-[15.5px] leading-relaxed">{site.sobre}</p> : null}
          <div className="flex flex-wrap gap-2">
            {zap ? (
              <LinkRastreado slug={slug} tipo="whatsapp" href={zap} className="site-botao">
                Falar no WhatsApp
              </LinkRastreado>
            ) : null}
            {canais.caixa ? (
              <LinkRastreado slug={slug} tipo="caixa" href={site.linkCaixa} className={zap ? 'site-botao-linha' : 'site-botao'}>
                Ver no site da CAIXA
              </LinkRastreado>
            ) : null}
            {site.instagram ? (
              <a className="site-botao-linha" href={`https://www.instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer">
                @{site.instagram}
              </a>
            ) : null}
            {site.endereco ? (
              <a className="site-botao-linha" href={linkComoChegar(site.endereco, l.cidade, l.uf)} target="_blank" rel="noopener noreferrer">
                Como chegar
              </a>
            ) : null}
          </div>
          <dl className="site-cartao grid grid-cols-2 gap-px overflow-hidden sm:grid-cols-4" style={{ background: 'var(--s-borda)' }}>
            {(
              [
                ['Bolões à venda', String(todos.length)],
                ['Cotas livres', String(cotasLivres)],
                ['Cotas a partir de', menorCota === null ? '—' : fmtMoeda(menorCota)],
              ] as const
            ).map(([t, v]) => (
              <div key={t} className="px-4 py-3.5" style={{ background: 'var(--s-cartao)' }}>
                <dt className="site-suave text-[13px]">{t}</dt>
                <dd className="mt-1 text-[22px] font-semibold leading-none">{v}</dd>
              </div>
            ))}
            <div className="px-4 py-3.5" style={{ background: 'var(--s-cartao)' }}>
              <dt className="site-suave text-[13px]">Próximo fechamento</dt>
              <dd className="mt-1 leading-none [&_.visor]:!text-[22px]">{proximoFechamento ? <Contagem alvo={proximoFechamento.toISOString()} /> : '—'}</dd>
            </div>
          </dl>
          {saiuAqui.length ? (
            <section className="site-cartao space-y-2 p-4" style={{ borderColor: 'var(--s-destaque)' }} aria-label="Saiu aqui">
              <div className="text-sm font-semibold" style={{ color: 'var(--s-destaque)' }}>
                Saiu aqui!
              </div>
              <ul className="space-y-1">
                {saiuAqui.slice(0, 3).map((p) => (
                  <li key={`${p.modalidade}-${p.concurso}`} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span>
                      <a href={`/${slug}/premios/${idDoPremio(p.modalidade, p.concurso)}`} className="font-semibold hover:underline">
                        {NOME_MODALIDADE[p.modalidade]} {p.concurso}
                      </a>{' '}
                      <span className="site-suave text-sm">
                        {p.data.split('-').reverse().join('/')} · {p.descricao}
                        {p.ganhadores > 1 ? ` · ${p.ganhadores} ganhadores` : ''}
                      </span>
                    </span>
                    {p.valor ? <span className="text-lg font-semibold">{fmtMoeda(p.valor)}</span> : null}
                  </li>
                ))}
              </ul>
              <p className="site-suave flex flex-wrap justify-between gap-2 text-xs">
                <span>Fonte: lista oficial de ganhadores da CAIXA e bolões premiados da lotérica.</span>
                <a href={`/${slug}/premios`} className="underline">
                  Todos os prêmios
                </a>
              </p>
            </section>
          ) : null}
          {especial ? (
            <div className="site-cartao flex flex-wrap items-center justify-between gap-3 p-4" style={{ borderColor: 'var(--s-destaque)' }}>
              <div>
                <div className="font-semibold">
                  {especial.nome}: sorteio em {especial.quando}
                </div>
                <div className="site-suave text-sm">
                  Apostas até {fmtDataCurta(especial.apostasAte)} às {fmtHoraMin(especial.apostasAte)}.
                </div>
              </div>
              <div className="[&_.visor]:!text-xl">
                <Contagem alvo={especial.sorteioEm.toISOString()} />
              </div>
              <a className="site-botao" href={`/${slug}?loteria=mega-sena#boloes`}>
                Ver bolões da Mega
              </a>
            </div>
          ) : null}
        </header>
        </div>
        <main id="boloes" className="mx-auto max-w-5xl space-y-4 px-4 pb-40">
          <h2 className="pt-2 text-xl font-semibold">Bolões à venda</h2>
          {chavePush ? <AvisoBolaoNovo slug={slug} chavePublica={chavePush} /> : null}
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="site-suave">Loteria</span>
              <select name="loteria" defaultValue={sp.loteria ?? ''} className="site-campo">
                <option value="">Todas</option>
                {modalidades.map((m) => (
                  <option key={m} value={m}>
                    {NOME_MODALIDADE[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="site-suave">Cota até</span>
              <select name="ate" defaultValue={sp.ate ?? ''} className="site-campo">
                <option value="">qualquer valor</option>
                {[10, 20, 50, 100].map((v) => (
                  <option key={v} value={v}>
                    R$ {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="site-suave">Ordem</span>
              <select name="ordem" defaultValue={ordem} className="site-campo">
                <option value="concurso">Sorteio mais próximo</option>
                <option value="preco">Menor preço</option>
                <option value="restam">Últimas cotas</option>
              </select>
            </label>
            {sp.tema ? <input type="hidden" name="tema" value={sp.tema} /> : null}
            <button className="site-botao" type="submit">
              Filtrar
            </button>
          </form>
          {boloes.length === 0 ? <p className="site-cartao site-suave p-6 text-center">Nenhum bolão à venda agora com esses filtros. Fale com a lotérica pelo WhatsApp.</p> : null}
          <div className="grid gap-3 md:grid-cols-2">
            {boloes.map((b) => (
              <article key={b.id} className="site-cartao flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-[17px] font-semibold">
                      <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: MODALIDADES[b.modalidade].cor }} />
                      {b.nomeModalidade}
                    </h3>
                    <p className="site-suave text-[13px]">
                      Concurso {b.concurso}
                      {b.fechaEm ? ` · até ${fmtDataLonga(b.fechaEm).slice(0, 11)} ${fmtHora(b.fechaEm).slice(0, 5)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-right">
                    <span className="block text-[22px] font-semibold leading-none">{fmtMoeda(b.valorCota)}</span>
                    <span className="site-suave text-xs">por cota</span>
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[13px]">
                    <span>
                      {b.jogos} {b.jogos > 1 ? 'jogos' : 'jogo'} de {b.dezenas} números
                    </span>
                    <span className="site-suave">
                      restam {fmtInt(b.disponiveis)} de {fmtInt(b.cotasTotal)}
                    </span>
                  </div>
                  <span className="site-trilho" aria-hidden>
                    <span style={{ width: `${b.cotasTotal ? Math.round(((b.cotasTotal - b.disponiveis) / b.cotasTotal) * 100) : 0}%` }} />
                  </span>
                </div>
                {b.chance.principalUmEm ? (
                  <p className="text-sm">
                    Chance do prêmio principal: <strong>1 em {fmtInt(b.chance.principalUmEm)}</strong>
                    {b.chance.algumPremioUmEm ? ` · algum prêmio: 1 em ${b.chance.algumPremioUmEm.toLocaleString('pt-BR')}` : ''}
                  </p>
                ) : null}
                {b.jogosNumeros ? (
                  <details className="text-sm">
                    <summary className="site-suave cursor-pointer">Ver os jogos{b.jogosDemonstracao ? ' (demonstração)' : ''}</summary>
                    <ol className="mt-1 space-y-0.5 font-mono text-xs">
                      {b.jogosNumeros.map((j, i) => (
                        <li key={i}>{j.map((n) => String(n).padStart(2, '0')).join(' ')}</li>
                      ))}
                    </ol>
                  </details>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  {canais.whatsapp ? <BotaoAdicionar id={b.id} modalidade={b.nomeModalidade} concurso={b.concurso} formato={b.formato} valorCota={b.valorCota} max={b.disponiveis} /> : null}
                  {canais.caixa ? (
                    <LinkRastreado slug={slug} tipo="caixa" bolaoId={b.id} href={site.linkCaixa} className={canais.whatsapp ? 'site-botao-linha' : 'site-botao'}>
                      Comprar na CAIXA
                    </LinkRastreado>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          {balcao.length ? (
            <section className="space-y-3 pt-6">
              <h2 className="text-xl font-semibold">Bolões para reservar na loja</h2>
              <p className="site-suave text-sm">Bolões registrados no terminal da lotérica. Reserve pelo WhatsApp: a cota só fica garantida depois da confirmação da loja, e o pagamento é feito na lotérica.</p>
              <div className="grid gap-3 md:grid-cols-2">
                {balcao.map((b) => (
                  <article key={`balcao-${b.id}`} className="site-cartao space-y-2 p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-lg font-semibold">
                        {b.nomeModalidade} {b.concurso}
                      </span>
                      <span className="text-lg font-semibold">
                        {fmtMoeda(b.valorCota)}
                        <span className="site-suave text-xs font-normal"> /cota</span>
                      </span>
                    </div>
                    <p className="site-suave text-sm">
                      {b.jogos} {b.jogos === 1 ? 'jogo' : 'jogos'} de {b.numeros} números · restam {b.disponiveis} de {b.cotasTotal} cotas · sorteio {fmtDataLonga(b.sorteioEm)} {fmtHora(b.sorteioEm).slice(0, 5)}
                    </p>
                    {site.whatsapp ? (
                      <LinkRastreado slug={slug} tipo="whatsapp" href={linkWhatsapp(site.whatsapp, `Olá, ${l.nome}! Quero reservar cota do bolão de balcão ${b.nomeModalidade} ${b.concurso} (${b.formato}).`)} className="site-botao">
                        Reservar pelo WhatsApp
                      </LinkRastreado>
                    ) : (
                      <p className="site-suave text-sm">Reserve na loja.</p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {premiados.length ? (
            <section className="space-y-3 pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold">Bolões premiados aqui</h2>
                <a href={`/${slug}/premios`} className="text-sm underline">
                  Todos os prêmios
                </a>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {premiados.map((p) => (
                  <article key={`${p.modalidade}${p.concurso}${p.premio}`} className="site-cartao space-y-1 p-4">
                    <a href={`/${slug}/premios/${idDoPremio(p.modalidade, p.concurso)}`} className="font-semibold hover:underline">
                      {NOME_MODALIDADE[p.modalidade]} {p.concurso}
                    </a>
                    <div className="text-2xl font-semibold" style={{ color: 'var(--s-destaque)' }}>
                      {fmtMoeda(p.premio)}
                    </div>
                    <div className="site-suave text-sm">{p.descricao}</div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <div className="grid gap-4 pt-6 md:grid-cols-2">
            {resultados.length ? (
              <section className="site-cartao space-y-3 p-5">
                <h2 className="text-lg font-semibold">Confira seu jogo</h2>
                <ConfiraJogo slug={slug} resultados={resultados.map((r) => ({ ...r, nome: NOME_MODALIDADE[r.modalidade] ?? r.modalidade }))} />
              </section>
            ) : null}
            <section className="site-cartao space-y-3 p-5">
              <h2 className="text-lg font-semibold">Palpite da sorte</h2>
              <PalpiteSorte opcoes={opcoesPalpite} />
            </section>
          </div>

          <footer className="site-suave mt-6 space-y-1.5 border-t pt-6 text-xs leading-relaxed" style={{ borderColor: 'var(--s-borda)' }}>
            <p>Bolões oficiais das Loterias CAIXA. O valor da cota inclui a tarifa de serviço de até 35%. Chances pelas tabelas oficiais (aproximadas para vários jogos).</p>
            <p>
              {canais.whatsapp ? 'Reserva pelo WhatsApp: a cota só fica garantida depois que a lotérica confirma. ' : ''}
              {canais.caixa ? 'Compra online: direto no site da CAIXA. ' : ''}Resultados oficiais em{' '}
              <a className="underline" href="https://loterias.caixa.gov.br" target="_blank" rel="noopener noreferrer">
                loterias.caixa.gov.br
              </a>
              .
            </p>
            {site.razaoSocial || site.cnpj ? (
              <p>
                {site.razaoSocial ?? l.nome}
                {site.cnpj ? ` · CNPJ ${formatarCnpj(site.cnpj)}` : ''} · Lotérica permissionária da CAIXA.
              </p>
            ) : null}
            <p>Aposte com responsabilidade. Proibido para menores de 18 anos (Lei 13.756/2018).</p>
            <Consentimento slug={site.slug} pixelMeta={site.pixelMeta ?? null} tagGoogle={site.tagGoogle ?? null} nome={site.loterica.nome} />
          </footer>
        </main>
      </Carrinho>
    </div>
  );
}

/** Site desligado em Meu site: só o nome, o contato e o aviso legal (fora da busca). */
function SiteEmPausa({ nome, whatsapp, tema }: { nome: string; whatsapp: string | null; tema: TemaSite }) {
  return (
    <div className="site flex min-h-screen items-center justify-center p-6" data-tema={tema}>
      <div className="site-cartao max-w-md space-y-3 p-6 text-center">
        <h1 className="text-2xl font-semibold">{nome}</h1>
        <p className="site-suave">O site está em pausa no momento. Para bolões e informações, fale com a lotérica.</p>
        {whatsapp ? (
          <a className="site-botao inline-block" href={linkWhatsapp(whatsapp, `Olá, ${nome}!`)} target="_blank" rel="noopener noreferrer">
            Falar no WhatsApp
          </a>
        ) : null}
        <p className="site-suave text-xs">Proibido para menores de 18 anos.</p>
      </div>
    </div>
  );
}
