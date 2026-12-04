import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { tarifaPorCota } from '@radar/core';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtHora, fmtInt, fmtMoeda, NOME_MODALIDADE } from '@/lib/formato';
import { vitrineAbertos } from '@/lib/mercado';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Bolões abertos' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const num = (v: string | undefined) => {
  if (!v) return null;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/**
 * Bolões abertos: a vitrine inteira de um concurso, na ordem da CAIXA (1ª fila, 2ª fila...), 30 por página,
 * com a colocação de cada bolão na cidade, no estado e no Brasil. Filtros por região, lotérica e cota.
 */
export default async function BoloesAbertos({ searchParams }: Props) {
  const sp = await searchParams;
  const filtro = { uf: sp.uf || null, cidade: sp.cidade || null, loterica: sp.q || null, cotaMin: num(sp.min), cotaMax: num(sp.max) };
  const v = await vitrineAbertos(fonteDeDados(), { chave: sp.concurso ?? null, filtro, pagina: Number(sp.pag) || 1 });
  const params = (extra: Record<string, string | number | null | undefined>) => {
    const u = new URLSearchParams();
    const base: Record<string, string | number | null | undefined> = { concurso: v.sel?.chave, uf: sp.uf, cidade: sp.cidade, q: sp.q, min: sp.min, max: sp.max, ...extra };
    for (const [k, x] of Object.entries(base)) if (x !== undefined && x !== null && x !== '') u.set(k, String(x));
    return `/mercado/vitrine?${u}`;
  };
  const filtrando = !!(sp.uf || sp.cidade || sp.q || sp.min || sp.max);

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Bolões abertos">
        A vitrine de bolões à venda na ordem em que a CAIXA mostra: a 1ª fila inteira (o 1º bolão de cada lotérica), depois a 2ª… 30 por página. Leitura de {fmtDataCurta(v.agora)} {fmtHora(v.agora)}.
      </CabecalhoPagina>

      {v.concursos.length ? (
        <nav className="flex flex-wrap gap-2">
          {v.concursos.map((c) => (
            <Link
              key={c.chave}
              href={params({ concurso: c.chave, pag: null })}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${c.chave === v.sel?.chave ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-zinc-950' : 'border-zinc-300 hover:border-zinc-400 dark:border-zinc-700'}`}
            >
              {NOME_MODALIDADE[c.modalidade]} {c.concurso}
            </Link>
          ))}
        </nav>
      ) : null}

      <form method="get" action="/mercado/vitrine" className="cartao flex flex-wrap items-end gap-3">
        {v.sel ? <input type="hidden" name="concurso" value={v.sel.chave} /> : null}
        <label className="flex flex-col gap-1">
          <span className="rotulo">UF</span>
          <select name="uf" defaultValue={sp.uf ?? ''} className="campo">
            <option value="">Brasil</option>
            {v.ufs.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Cidade</span>
          <input name="cidade" defaultValue={sp.cidade ?? ''} placeholder="ex.: São Paulo" className="campo w-40" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Lotérica</span>
          <input name="q" defaultValue={sp.q ?? ''} placeholder="nome ou código" className="campo w-48" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Cota de (R$)</span>
          <input name="min" defaultValue={sp.min ?? ''} inputMode="decimal" className="campo w-24" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">até (R$)</span>
          <input name="max" defaultValue={sp.max ?? ''} inputMode="decimal" className="campo w-24" />
        </label>
        <button className="botao" type="submit">
          Filtrar
        </button>
        {filtrando ? (
          <Link className="link text-sm" href={params({ uf: null, cidade: null, q: null, min: null, max: null, pag: null })}>
            limpar filtros
          </Link>
        ) : null}
      </form>

      {!v.sel ? (
        <p className="cartao text-sm text-zinc-500">Nenhum concurso à venda agora.</p>
      ) : (
        <section className="cartao space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">
              {NOME_MODALIDADE[v.sel.modalidade]} {v.sel.concurso}: {fmtInt(v.total)} {v.total === 1 ? 'bolão aberto' : 'bolões abertos'}
              {filtrando ? ' (filtrados)' : ''}
            </h2>
            <span className="text-sm text-zinc-500">
              página {v.pagina} de {v.paginas}
            </span>
          </div>
          {v.linhas.length ? (
            <div className="overflow-x-auto">
              <table className="tabela">
                <thead>
                  <tr>
                    <th className="text-right">Brasil</th>
                    <th className="text-right">UF</th>
                    <th className="text-right">Cidade</th>
                    <th>Lotérica</th>
                    <th>Formato</th>
                    <th className="text-right">Fila</th>
                    <th className="text-right">Cota</th>
                    <th className="text-right">Restam</th>
                    <th>Entrou</th>
                  </tr>
                </thead>
                <tbody>
                  {v.linhas.map(({ bolao: b, disponiveis, colocacao: c }) => (
                    <tr key={b.id}>
                      <td className="tabular text-right">
                        {c.brasil.posicao}º <span className="text-xs text-zinc-500">p{c.brasil.pagina}</span>
                      </td>
                      <td className="tabular text-right">
                        {c.uf.posicao}º <span className="text-xs text-zinc-500">p{c.uf.pagina}</span>
                      </td>
                      <td className="tabular text-right">
                        {c.cidade.posicao}º <span className="text-xs text-zinc-500">p{c.cidade.pagina}</span>
                      </td>
                      <td>
                        <Link className="link" href={`/lotericas/${b.loterica.codigoCaixa}`}>
                          {b.loterica.nome}
                        </Link>
                        <span className="ml-1 text-xs text-zinc-500">
                          {b.loterica.cidade}/{b.loterica.uf}
                        </span>
                      </td>
                      <td className="font-mono text-xs">
                        {b.jogos}J-{b.dezenas}D-{b.cotasTotal}C
                      </td>
                      <td className="tabular text-right">{b.fila}ª</td>
                      <td className="tabular whitespace-nowrap text-right" title={`${fmtMoeda(b.valorCotaBase)} sem tarifa`}>
                        {fmtMoeda(b.valorCotaBase + tarifaPorCota(b.valorCotaBase))}
                      </td>
                      <td className="tabular text-right">
                        {disponiveis}/{b.cotasTotal}
                      </td>
                      <td className="tabular whitespace-nowrap text-xs text-zinc-500">
                        {fmtDataCurta(new Date(b.entrouEm))} {fmtHora(new Date(b.entrouEm))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum bolão aberto com esses filtros.</p>
          )}
          {v.paginas > 1 ? (
            <nav className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Páginas">
              {v.pagina > 1 ? (
                <Link className="botao" href={params({ pag: v.pagina - 1 })}>
                  ← anterior
                </Link>
              ) : null}
              {[...new Set([1, v.pagina - 2, v.pagina - 1, v.pagina, v.pagina + 1, v.pagina + 2, v.paginas])]
                .filter((p) => p >= 1 && p <= v.paginas)
                .sort((a, b) => a - b)
                .map((p) => (
                  <Link key={p} href={params({ pag: p })} aria-current={p === v.pagina ? 'page' : undefined} className={`tabular rounded px-2.5 py-1 ${p === v.pagina ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-800'}`}>
                    {p}
                  </Link>
                ))}
              {v.pagina < v.paginas ? (
                <Link className="botao" href={params({ pag: v.pagina + 1 })}>
                  próxima →
                </Link>
              ) : null}
            </nav>
          ) : null}
          <p className="text-xs text-zinc-500">
            Cota com a tarifa de serviço (o preço que o cliente paga; passe o mouse para ver sem tarifa). Colocação calculada pela regra da vitrine (fila, depois chegada); com filtros, a colocação continua sendo a da vitrine
            inteira de cada escopo. Estimativas a partir das leituras da vitrine pública.
          </p>
        </section>
      )}
    </div>
  );
}
