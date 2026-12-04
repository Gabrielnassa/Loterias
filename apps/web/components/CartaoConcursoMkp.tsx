import { MODALIDADES, type BreakEven, type ChanceEsgotar, type ColocacaoPorEscopo, type ResumoConcursoLoja } from '@radar/core';
import Link from 'next/link';
import { Contagem } from '@/components/Contagem';
import { fmtDataCurta, fmtHoraMin, fmtMoeda, fmtPct } from '@/lib/formato';

/**
 * Cartão de um concurso nos Bolões MKP ("Por concurso"): quanto falta para fechar, a barra de cotas
 * (internet, balcão, à venda, sobra) com a marca do empate, a melhor colocação da loja nos 3 escopos e
 * cada bolão com a chance de esgotar. Estornados só aparecem quando pedidos (?estornados=1).
 */
export interface LinhaDoCartao {
  id: number | string;
  formato: string;
  status: string;
  estornado: boolean;
  cotasTotal: number;
  vendidasInternet: number;
  vendidasBalcao: number;
  disponiveis: number;
  valorCota: number;
  lucro: number;
  colocacaoAtual: ColocacaoPorEscopo | null;
  colocacaoEntrada: ColocacaoPorEscopo | null;
}

const pct = (v: number, t: number) => (t ? `${(v / t) * 100}%` : '0%');

function Selo({ l }: { l: LinhaDoCartao }) {
  if (l.estornado) return <span className="selo">estornado</span>;
  if (l.status === 'a_venda') return <span className="selo border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">à venda</span>;
  if (l.status === 'esgotado' || l.disponiveis === 0)
    return <span className="selo border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">esgotado</span>;
  return <span className="selo">sobrou {l.disponiveis}</span>;
}

export function CartaoConcursoMkp({
  r,
  linhas,
  breakEven,
  chance,
  linkBolao,
  mostrarEstornados,
  linkEstornados,
  agora,
}: {
  /** Instante da tela (a contagem anda a partir dele; na demonstração é o relógio simulado). */
  agora?: Date;
  r: ResumoConcursoLoja;
  linhas: readonly LinhaDoCartao[];
  breakEven: BreakEven | null;
  chance: (id: string) => ChanceEsgotar | null;
  linkBolao: (id: string | number) => string;
  mostrarEstornados: boolean;
  linkEstornados: string;
}) {
  const m = MODALIDADES[r.modalidade];
  const c = r.cotas;
  const vendidas = c.internet + c.balcao;
  const visiveis = linhas.filter((l) => mostrarEstornados || !l.estornado);
  const empate = r.emAberto && breakEven ? breakEven : null;
  const marca = empate?.pctNecessario ?? null;
  return (
    <article className="flex flex-col overflow-hidden rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pt-3.5">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-[16px] font-semibold">
            <span aria-hidden className="size-2.5 shrink-0 rounded-[2px]" style={{ background: m.cor }} />
            {m.nome} {r.concurso}
          </h3>
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {[r.sorteioEm ? `sorteio ${fmtDataCurta(r.sorteioEm)} às ${fmtHoraMin(r.sorteioEm)}` : null, r.emAberto && r.fechaEm ? `fecha ${fmtDataCurta(r.fechaEm)} às ${fmtHoraMin(r.fechaEm)}` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="text-right">
          {r.emAberto && r.fechaEm ? (
            <p className="leading-none [&_.visor]:!text-[18px]">
              <span className="mr-1.5 text-[12px] text-zinc-500 dark:text-zinc-400">fecha em</span>
              <Contagem alvo={r.fechaEm.toISOString()} alertaEm={30 * 60_000} {...(agora ? { agora: agora.toISOString() } : {})} />
            </p>
          ) : (
            <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">{r.emAberto ? 'à venda' : 'encerrado'}</p>
          )}
        </div>
      </header>

      <div className="px-4 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[13px] text-zinc-600 dark:text-zinc-300">
            <span className="text-[20px] font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">{vendidas}</span>
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">/{c.total} cotas</span> · {fmtPct(r.pctVendido)}
          </p>
          <p className="text-right text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {r.emAberto ? 'lucro em aberto' : 'lucro'}{' '}
            <span className={`text-[16px] font-semibold tabular-nums ${r.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{fmtMoeda(r.lucro)}</span>
          </p>
        </div>
        {/* barra de cotas com a marca do empate */}
        <div className="relative mt-2 pb-5">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" role="img" aria-label={`${c.internet} pela internet, ${c.balcao} no balcão, ${c.aVenda} à venda, ${c.sobra} sobraram`}>
            <span className="h-full bg-sky-700 dark:bg-sky-400" style={{ width: pct(c.internet, c.total) }} />
            <span className="h-full bg-sky-400 dark:bg-sky-700" style={{ width: pct(c.balcao, c.total) }} />
            <span className="h-full bg-rose-300 dark:bg-rose-500/50" style={{ width: pct(c.sobra, c.total) }} />
          </div>
          {marca !== null ? (
            <span className="absolute top-[-3px] flex -translate-x-1/2 flex-col items-center" style={{ left: `${Math.min(100, marca * 100)}%` }}>
              <span aria-hidden className="h-4 w-[2px] rounded bg-zinc-900 dark:bg-zinc-100" />
              <span className="mt-0.5 text-[11px] whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">empate {fmtPct(marca)}</span>
            </span>
          ) : null}
        </div>
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-zinc-600 dark:text-zinc-400">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2 rounded-full bg-sky-700 dark:bg-sky-400" />
            {c.internet} internet
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2 rounded-full bg-sky-400 dark:bg-sky-700" />
            {c.balcao} balcão
          </li>
          {r.emAberto ? (
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              {c.aVenda} à venda
            </li>
          ) : null}
          {c.sobra ? (
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-2 rounded-full bg-rose-300 dark:bg-rose-500/50" />
              {c.sobra} sobraram
            </li>
          ) : null}
          {empate ? (
            <li className="font-medium text-zinc-800 dark:text-zinc-200">
              {empate.cotasFaltando === null ? 'não empata nem vendendo tudo' : empate.cotasFaltando === 0 ? 'já empatou' : `faltam ${empate.cotasFaltando} ${empate.cotasFaltando === 1 ? 'cota' : 'cotas'} para empatar`}
            </li>
          ) : null}
        </ul>
      </div>

      <dl className="mx-4 mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-zinc-200 bg-zinc-200 text-[12px] dark:border-zinc-800 dark:bg-zinc-800">
        {(
          [
            ['cidade', 'Cidade'],
            ['uf', 'Estado'],
            ['brasil', 'Brasil'],
          ] as const
        ).map(([e, nome]) => {
          const p = r.melhor[e];
          return (
            <div key={e} className="bg-white px-2.5 py-2 dark:bg-zinc-900">
              <dt className="text-zinc-500 dark:text-zinc-400">{nome}</dt>
              <dd className="mt-0.5 tabular-nums">
                {p ? (
                  <>
                    <span className="text-[15px] font-semibold">{p.posicao}º</span>{' '}
                    <span className={p.pagina <= 2 ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'text-zinc-500 dark:text-zinc-400'}>pág. {p.pagina}</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mx-4 mt-2 text-[12px] text-zinc-500 dark:text-zinc-400">
        melhor colocação da loja · cota {r.faixaCota ? (r.faixaCota.min === r.faixaCota.max ? fmtMoeda(r.faixaCota.min) : `${fmtMoeda(r.faixaCota.min)} a ${fmtMoeda(r.faixaCota.max)}`) : '—'} · recebido{' '}
        {fmtMoeda(r.recebido)}
      </p>

      <ul className="mt-3 divide-y divide-zinc-100 border-t border-zinc-100 text-[13px] dark:divide-zinc-800 dark:border-zinc-800">
        {visiveis.map((l) => {
          const col = (l.status === 'a_venda' ? l.colocacaoAtual : null) ?? l.colocacaoEntrada ?? l.colocacaoAtual;
          const ch = l.status === 'a_venda' && !l.estornado ? chance(String(l.id)) : null;
          const v = l.vendidasInternet + l.vendidasBalcao;
          return (
            <li key={l.id} className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 ${l.estornado ? 'opacity-55' : ''}`}>
              <a className="codigo link min-w-0 flex-1 truncate text-xs" href={linkBolao(l.id)} title="Ver o detalhe do bolão">
                {l.formato}
              </a>
              <span className="w-12 text-right tabular-nums" title="vendidas (internet + balcão) / total">
                {v}/{l.cotasTotal}
              </span>
              <span className="w-[4.5rem] text-right text-zinc-500 tabular-nums dark:text-zinc-400">{fmtMoeda(l.valorCota)}</span>
              <span className="w-24 text-zinc-500 tabular-nums dark:text-zinc-400" title="colocação no estado">
                {col ? `UF ${col.uf.posicao}º p${col.uf.pagina}` : '—'}
              </span>
              <Selo l={l} />
              {ch ? (
                <span className="basis-full text-[12px] text-zinc-500 dark:text-zinc-400">
                  chance de esgotar <span className="font-medium text-zinc-800 tabular-nums dark:text-zinc-200">{fmtPct(ch.chance)}</span> ({ch.n} parecidos)
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      {r.estornados ? (
        <p className="border-t border-zinc-100 px-4 py-2 text-[12px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          {r.estornados} {r.estornados === 1 ? 'estornado' : 'estornados'} {mostrarEstornados ? 'na lista (não entram nas contas)' : 'escondido' + (r.estornados === 1 ? '' : 's')} ·{' '}
          <Link className="link" href={linkEstornados}>
            {mostrarEstornados ? 'esconder' : 'mostrar'}
          </Link>
        </p>
      ) : null}
    </article>
  );
}
