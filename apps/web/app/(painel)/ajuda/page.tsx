import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { buscarAjuda, TOPICOS_AJUDA } from '@radar/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ajuda' };

/** Ajuda: passo a passo curto (textos próprios) com busca e atalhos para a tela certa. */
export default async function Ajuda({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const lista = buscarAjuda(sp.q ?? null);
  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Ajuda">
        Passo a passo do que mais se pergunta. Não achou? Use a busca do topo (Ctrl K) para ir direto a uma tela.
      </CabecalhoPagina>
      <form method="get" className="cartao flex flex-wrap items-end gap-2">
        <label className="flex flex-1 flex-col gap-1">
          <span className="rotulo">Buscar na ajuda</span>
          <input name="q" defaultValue={sp.q ?? ''} placeholder="ex.: notificação no iPhone, etiqueta, franquia" className="campo w-full" />
        </label>
        <button className="botao" type="submit">
          Buscar
        </button>
      </form>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Tópicos">
        {TOPICOS_AJUDA.map((t) => (
          <a key={t.id} href={`#${t.id}`} className="rounded-md border border-zinc-200 px-2.5 py-1 hover:border-sky-600/50 dark:border-zinc-800">
            {t.titulo}
          </a>
        ))}
      </nav>
      {lista.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {lista.map((t) => (
            <section key={t.id} id={t.id} className="cartao scroll-mt-20 space-y-2">
              <h2 className="text-lg font-semibold">{t.titulo}</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.resumo}</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {t.passos.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
              {t.dicas?.length ? (
                <ul className="space-y-1 text-xs text-zinc-500">
                  {t.dicas.map((d) => (
                    <li key={d}>Dica: {d}</li>
                  ))}
                </ul>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-1">
                {t.links.map(([href, nome]) => (
                  <Link key={href} href={href} className="botao">
                    {nome}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="cartao text-sm text-zinc-500">Nada encontrado para &quot;{sp.q}&quot;.</p>
      )}
    </div>
  );
}
