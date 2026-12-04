import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MolduraPremios } from '@/components/site/MolduraPremios';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtMoeda } from '@/lib/formato';
import { DIAS_GALERIA, galeriaDoSite, siteDoSlug, urlPublicaDoSite } from '@/lib/site';
import { tituloDoPremio } from '@radar/core';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await siteDoSlug(fonteDeDados(), slug);
  if (!site) return { title: 'Lotérica não encontrada' };
  const titulo = `Prêmios que saíram na ${site.loterica.nome}`;
  const descricao = `Bolões e apostas premiados na ${site.loterica.nome}, em ${site.loterica.cidade}/${site.loterica.uf}, no último ano.`;
  return {
    title: { absolute: titulo },
    description: descricao,
    alternates: { canonical: urlPublicaDoSite(site, '/premios') },
    openGraph: { title: titulo, description: descricao, type: 'website', locale: 'pt_BR', siteName: site.loterica.nome },
    robots: site.publicado ? { index: true, follow: true } : { index: false, follow: false },
  };
}

const dataCurta = (iso: string) => iso.split('-').reverse().join('/');

/** Galeria de prêmios: um concurso premiado por linha, cada um com página própria para compartilhar. */
export default async function GaleriaDePremios({ params }: Props) {
  const { slug } = await params;
  const fonte = fonteDeDados();
  const site = await siteDoSlug(fonte, slug);
  if (!site || !site.publicado) notFound();
  const l = site.loterica;
  const [premios, simulado] = await Promise.all([galeriaDoSite(fonte, site).catch(() => []), fonte.simulado().catch(() => false)]);
  const total = premios.reduce((s, p) => s + (p.valor ?? 0), 0);
  return (
    <MolduraPremios tema={site.tema} nome={l.nome} inicio={`/${slug}`} local={`${l.cidade}/${l.uf}`}>
      <h1 className="text-[28px] font-semibold leading-tight">Saiu aqui</h1>
      <p className="site-suave mt-1">
        {premios.length
          ? `${premios.length} ${premios.length === 1 ? 'concurso premiado' : 'concursos premiados'} nos últimos ${DIAS_GALERIA / 365 === 1 ? '12 meses' : `${DIAS_GALERIA} dias`}${total ? `, ${fmtMoeda(total)} em prêmios` : ''}.`
          : 'Ainda não há prêmios para mostrar. Assim que um bolão ou aposta da lotérica for premiado, ele aparece aqui.'}
      </p>
      {simulado && premios.length ? <p className="mt-3 text-sm font-medium">Dados de demonstração (simulados): estes prêmios não aconteceram de verdade.</p> : null}
      {premios.length ? (
        <ol className="mt-6 divide-y border-y" style={{ borderColor: 'var(--s-borda)' }}>
          {premios.map((p) => (
            <li key={p.id} style={{ borderColor: 'var(--s-borda)' }}>
              <a href={`/${slug}/premios/${p.id}`} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-0.5 py-3 hover:underline">
                <span className="font-medium">{tituloDoPremio(p)}</span>
                <span className="text-right font-semibold tabular-nums">{p.valor ? fmtMoeda(p.valor) : ''}</span>
                <span className="site-suave text-sm">
                  {dataCurta(p.data)} · {p.origem === 'lista-oficial' ? 'lista oficial da CAIXA' : p.linhas.length > 1 ? `${p.linhas.length} bolões` : 'bolão'}
                </span>
                <span className="site-suave text-right text-sm">compartilhar</span>
              </a>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="mt-6">
        <a className="site-botao inline-block" href={`/${slug}#boloes`}>
          Ver os bolões à venda
        </a>
      </p>
    </MolduraPremios>
  );
}
