import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtAtraso, fmtInt, fmtMoeda, fmtPct } from '@/lib/formato';
import { concorrencia } from '@/lib/mercado';
import { locais } from '@/lib/servico';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Concorrência por bairro' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/**
 * Concorrência por bairro (dentro da cidade) ou por cidade (dentro do estado): quantas lotéricas disputam a
 * abertura em cada lugar, quão rápido entram, quem domina a página 1 e quanto está à venda agora.
 */
export default async function Concorrencia({ searchParams }: Props) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const [minha, loc] = await Promise.all([fonte.minhaLoterica(), locais(fonte)]);
  const nivel = sp.nivel === 'cidade' ? 'cidade' : 'bairro';
  const uf = (sp.uf || minha?.uf || loc.ufs[0] || 'SP').toUpperCase();
  const cidades = loc.cidades[uf] ?? [];
  const cidade = sp.cidade || (minha?.uf === uf ? minha.cidade : null) || cidades[0] || '';
  const semanas = Math.min(13, Math.max(1, Number(sp.semanas) || 4));
  const r = await concorrencia(fonte, { nivel, uf, cidade, semanas });
  const max = Math.max(1, ...r.locais.map((l) => l.participacoes));
  const meuLocal = minha ? (nivel === 'bairro' ? minha.bairro : minha.cidade) : null;

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo={<>Concorrência por {nivel === 'bairro' ? 'bairro' : 'cidade'}</>}>
        Quem disputa a abertura em cada {nivel === 'bairro' ? `bairro de ${cidade}` : `cidade de ${uf}`} nas últimas {semanas} semanas: participações, rapidez (atraso mediano), página 1 do estado e o que
        está à venda agora. Clique num local para ver as lotéricas. Pela distância da sua loja: <Link className="link" href="/concorrencia/raio">concorrentes por distância</Link>.
      </CabecalhoPagina>

      <form method="get" action="/concorrencia" className="cartao flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="rotulo">Agrupar por</span>
          <select name="nivel" defaultValue={nivel} className="campo">
            <option value="bairro">Bairro (numa cidade)</option>
            <option value="cidade">Cidade (no estado)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">UF</span>
          <select name="uf" defaultValue={uf} className="campo">
            {loc.ufs.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        {nivel === 'bairro' ? (
          <label className="flex flex-col gap-1">
            <span className="rotulo">Cidade</span>
            <select name="cidade" defaultValue={cidade} className="campo">
              {cidades.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="flex flex-col gap-1">
          <span className="rotulo">Período</span>
          <select name="semanas" defaultValue={String(semanas)} className="campo">
            {[1, 2, 4, 8, 13].map((s) => (
              <option key={s} value={s}>
                {s} {s === 1 ? 'semana' : 'semanas'}
              </option>
            ))}
          </select>
        </label>
        <button className="botao" type="submit">
          Ver
        </button>
      </form>

      {r.locais.length ? (
        <section className="cartao overflow-x-auto">
          <div className="min-w-[680px] space-y-1">
          <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] gap-2 border-b border-zinc-200 px-2 pb-2 dark:border-zinc-800">
            {['Local', 'Abriram / lotéricas', 'Participações', 'Atraso mediano', 'Pág. 1 (UF)', 'À venda agora'].map((t, i) => (
              <span key={t} className={`rotulo ${i ? 'text-right' : ''}`}>
                {t}
              </span>
            ))}
          </div>
          {r.locais.map((l) => {
            const meu = meuLocal && l.local.toLowerCase() === meuLocal.toLowerCase();
            return (
              <details key={l.local} className={`group rounded-md ${meu ? 'bg-sky-50 dark:bg-sky-400/[0.05]' : ''}`}>
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))] items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-medium">
                      <span aria-hidden className="text-zinc-400 transition-transform group-open:rotate-90">›</span>
                      <span className="truncate">{l.local}</span>
                      {meu ? <span className="selo border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-200">você</span> : null}
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <span className="block h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{ width: `${((l.participacoes / max) * 100).toFixed(1)}%` }} />
                    </span>
                  </span>
                  <span className="tabular text-right">
                    {l.ativas}
                    <span className="text-zinc-400">/{l.lotericas}</span>
                  </span>
                  <span className="tabular text-right">{fmtInt(l.participacoes)}</span>
                  <span className="tabular text-right">{fmtAtraso(l.atrasoMedianoS)}</span>
                  <span className="tabular text-right">{fmtPct(l.pctPagina1)}</span>
                  <span className="tabular text-right">
                    {fmtInt(l.boloesAbertos)} <span className="text-xs text-zinc-500">{l.valorAberto ? fmtMoeda(l.valorAberto) : ''}</span>
                  </span>
                </summary>
                <div className="px-2 pb-3 pl-7">
                  <div className="overflow-x-auto">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Lotérica</th>
                        <th className="text-right">Participações</th>
                        <th className="text-right">Atraso mediano</th>
                        <th className="text-right">Pág. 1 (UF)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {l.ranking.map((x) => (
                        <tr key={x.loterica.codigoCaixa} className={minha?.codigoCaixa === x.loterica.codigoCaixa ? 'font-semibold' : ''}>
                          <td>
                            <Link className="link" href={`/lotericas/${x.loterica.codigoCaixa}`}>
                              {x.loterica.nome}
                            </Link>
                            {nivel === 'cidade' && x.loterica.bairro ? <span className="ml-1 text-xs text-zinc-500">{x.loterica.bairro}</span> : null}
                          </td>
                          <td className="tabular text-right">{x.participacoes}</td>
                          <td className="tabular text-right">{fmtAtraso(x.atrasoMedianoS)}</td>
                          <td className="tabular text-right">{fmtPct(x.pctPagina1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              </details>
            );
          })}
          </div>
        </section>
      ) : (
        <p className="cartao text-sm text-zinc-500">Nenhuma lotérica conhecida neste local ainda. O mapa enche conforme o coletor vê os bolões.</p>
      )}
      <p className="text-xs text-zinc-500">
        Bairro = o informado no cadastro da lotérica na CAIXA (quando vem na vitrine). Colocação e página do estado no momento em que o 1º bolão entrou; estimativas a partir das leituras da vitrine pública.
      </p>
    </div>
  );
}
