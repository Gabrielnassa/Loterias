import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CompartilharPremio } from '@/components/site/CompartilharPremio';
import { MolduraPremios } from '@/components/site/MolduraPremios';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataLonga, fmtMoeda } from '@/lib/formato';
import { galeriaDoSite, siteDoSlug, urlPublicaDoSite, type ConfigSite } from '@/lib/site';
import { lerIdDoPremio, MODALIDADES, textoCompartilharPremio, tituloDoPremio, type PremioGaleria } from '@radar/core';
import type { FonteDadosRaioX } from '@/lib/dados';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; premio: string }> };

/** O prêmio do link (só os que a galeria do site mostra: nada fora dela é publicado). */
async function carregar(fonte: FonteDadosRaioX, slug: string, id: string): Promise<{ site: ConfigSite; premio: PremioGaleria; simulado: boolean } | null> {
  if (!lerIdDoPremio(id)) return null;
  const site = await siteDoSlug(fonte, slug);
  if (!site || !site.publicado) return null;
  const premio = (await galeriaDoSite(fonte, site).catch(() => [])).find((p) => p.id === id);
  // banco com dados do seed ou coletor em fonte de teste: o prêmio é de demonstração
  return premio ? { site, premio, simulado: await fonte.simulado().catch(() => false) } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, premio: id } = await params;
  const r = await carregar(fonteDeDados(), slug, id);
  if (!r) return { title: 'Prêmio não encontrado' };
  const { site, premio: p } = r;
  const titulo = `Saiu aqui! ${tituloDoPremio(p)}${p.valor ? ` · ${fmtMoeda(p.valor)}` : ''}`;
  const descricao = `Premiado na ${site.loterica.nome}, ${site.loterica.cidade}/${site.loterica.uf}. Veja os bolões à venda e faça a sua aposta.`;
  const imagem = `/${slug}/premios/${p.id}/imagem`;
  return {
    title: { absolute: titulo },
    description: descricao,
    ...(site.dominio ? { metadataBase: new URL(`https://${site.dominio}`) } : process.env.RADAR_SITE_URL ? { metadataBase: new URL(process.env.RADAR_SITE_URL) } : {}),
    alternates: { canonical: urlPublicaDoSite(site, `/premios/${p.id}`) },
    openGraph: { title: titulo, description: descricao, type: 'article', locale: 'pt_BR', siteName: site.loterica.nome, images: [{ url: imagem, width: 1080, height: 1080, alt: titulo }] },
    twitter: { card: 'summary_large_image', title: titulo, description: descricao, images: [imagem] },
    robots: r.simulado ? { index: false, follow: false } : { index: true, follow: true },
  };
}

/** Um prêmio da loja, com prévia própria para o link (WhatsApp, Instagram, Facebook). */
export default async function PaginaDoPremio({ params }: Props) {
  const { slug, premio: id } = await params;
  const fonte = fonteDeDados();
  const r = await carregar(fonte, slug, id);
  if (!r) notFound();
  const { site, premio: p } = r;
  const l = site.loterica;
  const url = urlPublicaDoSite(site, `/premios/${p.id}`);
  const cor = MODALIDADES[p.modalidade].cor;
  return (
    <MolduraPremios tema={site.tema} nome={l.nome} inicio={`/${slug}`} local={`${l.cidade}/${l.uf}`}>
      <p className="text-sm font-semibold" style={{ color: 'var(--s-destaque)' }}>
        Saiu aqui
      </p>
      <h1 className="mt-1 text-[30px] font-semibold leading-tight sm:text-[36px]">
        <span className="mr-2 inline-block size-3 rounded-full align-middle" style={{ background: cor }} aria-hidden />
        {MODALIDADES[p.modalidade].nome} {p.concurso.toLocaleString('pt-BR')}
      </h1>
      <p className="site-suave mt-1 capitalize">{fmtDataLonga(`${p.data}T15:00:00Z`)}</p>
      {p.valor ? <p className="mt-5 text-[40px] font-semibold leading-none tabular-nums">{fmtMoeda(p.valor)}</p> : null}
      <dl className="mt-6 divide-y border-y text-[15px]" style={{ borderColor: 'var(--s-borda)' }}>
        {p.linhas.map((x, i) => (
          <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5" style={{ borderColor: 'var(--s-borda)' }}>
            <dt>
              {x.descricao}
              {x.ganhadores > 1 ? <span className="site-suave"> · {x.ganhadores} ganhadores</span> : null}
            </dt>
            <dd className="tabular-nums">{x.valor ? fmtMoeda(x.valor) : <span className="site-suave">valor não informado</span>}</dd>
          </div>
        ))}
      </dl>
      {r.simulado ? <p className="mt-3 text-sm font-medium">Dados de demonstração (simulados): este prêmio não aconteceu de verdade.</p> : null}
      <p className="site-suave mt-2 text-sm">
        {p.origem === 'lista-oficial' ? 'Fonte: lista oficial de ganhadores da CAIXA.' : 'Bolão vendido pela lotérica, conferido com o resultado oficial da CAIXA.'}
      </p>
      <section className="mt-8 space-y-3">
        <h2 className="font-semibold">Compartilhe</h2>
        <CompartilharPremio url={url} texto={textoCompartilharPremio(p, l.nome, '').trim()} titulo={`Saiu aqui! ${tituloDoPremio(p)}`} />
      </section>
      <p className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
        <a className="site-botao inline-block" href={`/${slug}#boloes`}>
          Ver os bolões à venda
        </a>
        <a className="self-center underline" href={`/${slug}/premios`}>
          Todos os prêmios
        </a>
      </p>
    </MolduraPremios>
  );
}
