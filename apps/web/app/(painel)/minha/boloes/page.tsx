import Link from 'next/link';
import { EstornoBotao } from '@/components/EstornoBotao';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { diaSP } from '@radar/core';
import { fmtDataCurta, fmtHora, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { boloesMkp, detalheBolaoMkp, MinhaIndisponivel } from '@/lib/minha';
import { DetalheBolao } from '@/components/DetalheBolao';
import { extrasBoloesMkp } from '@/lib/minha-extras';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Bolões MKP' };

export default async function BoloesMkp({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const dias = Number(sp.dias) || 7;
  let d;
  try {
    d = await boloesMkp(fonteDeDados(), { dias, loja: sp.loja ?? null });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const ativos = d.linhas.filter((l) => l.status === 'a_venda' && !l.estornado);
  const linkBolao = (id: string | number) => `?${new URLSearchParams({ loja: d.loterica.codigoCaixa, dias: String(dias), ...(sp.visao ? { visao: sp.visao } : {}), bolao: String(id) })}`;
  const fecharDetalhe = `?${new URLSearchParams({ loja: d.loterica.codigoCaixa, dias: String(dias), ...(sp.visao ? { visao: sp.visao } : {}) })}`;
  const detalhe = sp.bolao ? await detalheBolaoMkp(fonteDeDados(), { id: sp.bolao, loja: d.loterica.codigoCaixa }).catch(() => null) : null;
  const extras = await extrasBoloesMkp(fonteDeDados(), d.linhas).catch(() => ({ porBolao: new Map(), reguas: [] }));
  const poucaVisibilidade = ativos.filter((l) => extras.porBolao.get(String(l.id))?.visibilidade === 'baixa');
  const VIS: Record<string, [string, string]> = {
    quente: ['zona quente', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200'],
    boa: ['visível', 'bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-200'],
    baixa: ['pouca visibilidade', 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'],
  };
  const total = d.linhas.filter((l) => !l.estornado);
  const hojeSP = diaSP(fonteDeDados().agora());
  const deHoje = total.filter((l) => diaSP(l.entradaEm) === hojeSP);
  const porConcurso = sp.visao === 'concurso';
  const grupos = [...new Set(d.linhas.map((l) => `${l.modalidade}|${l.concurso}`))].map((k) => {
    const ls = d.linhas.filter((l) => `${l.modalidade}|${l.concurso}` === k);
    const ok = ls.filter((l) => !l.estornado);
    return {
      chave: k,
      modalidade: ls[0]!.modalidade,
      concurso: ls[0]!.concurso,
      linhas: ls,
      vendidas: ok.reduce((s, l) => s + l.vendidasInternet + l.vendidasBalcao, 0),
      cotas: ok.reduce((s, l) => s + l.cotasTotal, 0),
      recebido: ok.reduce((s, l) => s + l.recebido, 0),
      lucro: ok.reduce((s, l) => s + l.lucro, 0),
      aVenda: ok.filter((l) => l.status === 'a_venda').length,
    };
  });
  return (
    <div className="space-y-6">
      {detalhe ? <DetalheBolao d={detalhe} fechar={fecharDetalhe} /> : sp.bolao ? <p className="cartao text-sm text-zinc-500">Bolão não encontrado entre os da loja.</p> : null}
      {d.pelaVitrine ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Sem banco de dados: estes são os bolões da loja que estão na vitrine agora (concursos à venda), com a colocação atual. Balcão, estornos e o histórico dos dias anteriores aparecem com o sistema completo.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi rotulo="Lucro de hoje" destaque valor={<span className={deHoje.reduce((s, l) => s + l.lucro, 0) < 0 ? 'text-rose-600 dark:text-rose-400' : ''}>{fmtMoeda(deHoje.reduce((s, l) => s + l.lucro, 0))}</span>} detalhe={`${deHoje.length} ${deHoje.length === 1 ? 'bolão' : 'bolões'} de hoje · em aberto até fecharem`} />
        <Kpi rotulo="Franquia de hoje" valor={fmtMoeda(d.franquia.usado)} detalhe={`de ${fmtMoeda(d.franquia.limite)} · disponível ${fmtMoeda(d.franquia.disponivel)}`} />
        <Kpi rotulo="Bolões à venda" valor={ativos.length} detalhe={`${ativos.reduce((s, l) => s + l.disponiveis, 0)} cotas disponíveis`} />
        <Kpi rotulo={`Recebido (${dias} dias)`} valor={fmtMoeda(total.reduce((s, l) => s + l.recebido, 0))} detalhe={`internet ${total.reduce((s, l) => s + l.vendidasInternet, 0)} · balcão ${total.reduce((s, l) => s + l.vendidasBalcao, 0)} cotas`} />
        <Kpi rotulo={`Lucro (${dias} dias)`} valor={fmtMoeda(total.reduce((s, l) => s + l.lucro, 0))} detalhe="tarifa − sobra + comissão" />
      </div>

      {poucaVisibilidade.length ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <strong>{poucaVisibilidade.length === 1 ? '1 bolão está' : `${poucaVisibilidade.length} bolões estão`} depois da página 5 na UF</strong> (pouca gente rola até lá):{' '}
          {poucaVisibilidade.map((l) => `${NOME_MODALIDADE[l.modalidade]} ${l.concurso} ${l.formato}`).join(', ')}. Bolões da 1ª fila (o 1º de cada lotérica) ficam na frente: entrar cedo na abertura ajuda.
        </p>
      ) : null}

      {extras.reguas.length ? (
        <section className="cartao space-y-4">
          <h2 className="font-semibold">Onde estão os seus bolões na vitrine</h2>
          {extras.reguas.map(({ concurso: c, regua: r }) => (
            <div key={c.chave} className="space-y-1">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <strong>
                  {NOME_MODALIDADE[c.modalidade]} {c.concurso}
                </strong>
                <span className="text-xs text-zinc-500">{r.totalPaginas} páginas na vitrine Brasil · {r.filas.length} filas</span>
              </div>
              <div className="relative h-7 overflow-hidden rounded-md border border-zinc-300 dark:border-zinc-700" role="img" aria-label={`Régua de páginas: ${r.filas.map((f) => `${f.fila}ª fila páginas ${f.de} a ${f.ate}`).join('; ')}`}>
                {r.filas.map((f, i) => (
                  <span
                    key={f.fila}
                    title={`${f.fila}ª fila: págs. ${f.de} a ${f.ate}`}
                    className={`absolute inset-y-0 ${i % 2 ? 'bg-zinc-200 dark:bg-zinc-800' : 'bg-zinc-100 dark:bg-zinc-900'}`}
                    style={{ left: `${((f.de - 1) / Math.max(1, r.totalPaginas)) * 100}%`, width: `${((f.ate - f.de + 1) / Math.max(1, r.totalPaginas)) * 100}%` }}
                  />
                ))}
                <span className="absolute inset-y-0 left-0 bg-emerald-500/30" style={{ width: `${(Math.min(2, r.totalPaginas) / Math.max(1, r.totalPaginas)) * 100}%`, minWidth: 6 }} title="zona quente: págs. 1 e 2" />
                {r.meus.map((b) => (
                  <span key={b.id} className="absolute inset-y-0 w-1 bg-sky-600 dark:bg-sky-400" style={{ left: `calc(${((b.pagina - 0.5) / Math.max(1, r.totalPaginas)) * 100}% - 2px)` }} title={`seu bolão: pág. ${b.pagina} (${b.fila}ª fila)`} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 text-xs text-zinc-500">
                <span>
                  <span className="mr-1 inline-block size-2 bg-emerald-500/50" />
                  zona quente (págs. 1–2)
                </span>
                <span>
                  <span className="mr-1 inline-block size-2 bg-sky-600 dark:bg-sky-400" />
                  seus bolões: {r.meus.map((b) => `pág. ${b.pagina}`).join(', ') || '—'}
                </span>
                {r.filas.slice(0, 3).map((f) => (
                  <span key={f.fila}>
                    {f.fila}ª fila: págs. {f.de}–{f.ate}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {d.breakEven.length ? (
        <section className="cartao">
          <h2 className="mb-2 font-semibold">Break-even dos bolões à venda</h2>
          <ul className="flex flex-wrap gap-3 text-sm">
            {d.breakEven.map((b) => (
              <li key={`${b.modalidade}${b.concurso}`} className="rounded-md border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                {NOME_MODALIDADE[b.modalidade]} {b.concurso}:{' '}
                <strong>
                  {b.breakEven.cotasFaltando === null ? 'não empata nem vendendo tudo' : b.breakEven.cotasFaltando === 0 ? 'já empatou' : `${b.breakEven.cotasFaltando} cotas pro break-even`}
                </strong>
                {b.breakEven.pctNecessario !== null ? <span className="text-zinc-500"> ({fmtPct(b.breakEven.pctNecessario)} do total vendido)</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="cartao space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <FormFiltros>
            <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
            <Seletor nome="dias" rotulo="Período" valor={String(dias)} opcoes={[['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias']]} />
            {porConcurso ? <input type="hidden" name="visao" value="concurso" /> : null}
          </FormFiltros>
          <nav aria-label="Visão" className="inline-flex h-9 items-center rounded-md bg-zinc-200/60 p-[3px] text-[13px] font-medium dark:bg-zinc-800/70">
            {(
              [
                ['', 'Lista'],
                ['concurso', 'Por concurso'],
              ] as const
            ).map(([v, t]) => {
              const ativo = (v === 'concurso') === porConcurso;
              return (
                <Link
                  key={t}
                  href={`?${new URLSearchParams({ loja: d.loterica.codigoCaixa, dias: String(dias), ...(v ? { visao: v } : {}) })}`}
                  aria-current={ativo ? 'page' : undefined}
                  className={`flex h-full items-center rounded-[5px] px-3 ${ativo ? 'bg-white text-zinc-900 shadow-painel dark:bg-zinc-700 dark:text-white' : 'text-zinc-500'}`}
                >
                  {t}
                </Link>
              );
            })}
          </nav>
          <div className="flex gap-2">
            <a className="botao" href={`/api/minha/boloes?dias=${dias}&loja=${d.loterica.codigoCaixa}&formato=csv`}>CSV</a>
            <a className="botao" href={`/api/minha/boloes?dias=${dias}&loja=${d.loterica.codigoCaixa}&formato=xlsx`}>Excel</a>
          </div>
        </div>
        {porConcurso ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {grupos.map((g) => (
              <div key={g.chave} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">
                    {NOME_MODALIDADE[g.modalidade]} {g.concurso}
                  </h3>
                  <span className={`text-sm font-semibold ${g.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{fmtMoeda(g.lucro)}</span>
                </div>
                <p className="text-[12.5px] text-zinc-500">
                  {g.linhas.length} {g.linhas.length === 1 ? 'bolão' : 'bolões'} · {g.aVenda} à venda · {g.vendidas}/{g.cotas} cotas vendidas · recebido {fmtMoeda(g.recebido)}
                </p>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <span className="block h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{ width: `${g.cotas ? Math.round((g.vendidas / g.cotas) * 100) : 0}%` }} />
                </span>
                <ul className="mt-3 divide-y divide-zinc-100 text-[13px] dark:divide-zinc-800">
                  {g.linhas.map((l) => {
                    const c = l.colocacaoAtual ?? l.colocacaoEntrada;
                    return (
                      <li key={l.id} className={`flex flex-wrap items-center justify-between gap-2 py-1.5 ${l.estornado ? 'opacity-50' : ''}`}>
                        <a className="codigo link text-xs" href={linkBolao(l.id)} title="Ver o detalhe do bolão">
                          {l.formato}
                        </a>
                        <span className="tabular">
                          {l.vendidasInternet + l.vendidasBalcao}/{l.cotasTotal}
                        </span>
                        <span className="tabular text-zinc-500">{fmtMoeda(l.valorCota)}</span>
                        <span className="tabular text-zinc-500">{c ? `UF ${c.uf.posicao}º p${c.uf.pagina}` : '—'}</span>
                        <span className={`tabular ${l.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmtMoeda(l.lucro)}</span>
                        <span className="text-xs text-zinc-500">{l.estornado ? 'estornado' : l.status === 'a_venda' ? 'à venda' : 'encerrado'}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {grupos.length === 0 ? <p className="py-6 text-center text-sm text-zinc-500">Nenhum bolão no período.</p> : null}
          </div>
        ) : null}
        <div className={`overflow-x-auto ${porConcurso ? 'hidden' : ''}`}>
          <table className="tabela min-w-[1300px]">
            <thead>
              <tr>
                <th>Entrada</th>
                <th>Concurso</th>
                <th>Formato</th>
                <th className="text-right" title="internet + balcão / total">Vendidas</th>
                <th className="text-right">Cota</th>
                <th className="text-right">Recebido</th>
                <th className="text-right">Custo</th>
                <th className="text-right">Lucro</th>
                <th className="text-right">Fila</th>
                <th className="text-right" title="colocação atual (entrada)">UF</th>
                <th className="text-right">Cidade</th>
                <th className="text-right">Brasil</th>
                <th>Visibilidade</th>
                <th className="text-right" title="pelos bolões parecidos (mesma faixa de cota e % vendido na mesma altura da janela) dos concursos fechados nos últimos 30 dias">Chance de esgotar</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {d.linhas.map((l) => {
                const c = l.colocacaoAtual ?? l.colocacaoEntrada;
                return (
                  <tr key={l.id} className={l.estornado ? 'opacity-50' : ''}>
                    <td className="whitespace-nowrap">
                      {fmtDataCurta(l.entradaEm)} {fmtHora(l.entradaEm)}
                    </td>
                    <td className="whitespace-nowrap">
                      {NOME_MODALIDADE[l.modalidade]} {l.concurso}
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs">
                      <a className="link" href={linkBolao(l.id)} title="Ver o detalhe do bolão">
                        {l.formato}
                      </a>
                    </td>
                    <td className="text-right">
                      {l.vendidasInternet + l.vendidasBalcao}/{l.cotasTotal}
                      {l.vendidasBalcao ? <span className="ml-1 text-xs text-zinc-500">({l.vendidasBalcao} balcão)</span> : null}
                    </td>
                    <td className="whitespace-nowrap text-right">{fmtMoeda(l.valorCota)}</td>
                    <td className="whitespace-nowrap text-right">{fmtMoeda(l.recebido)}</td>
                    <td className="whitespace-nowrap text-right">{fmtMoeda(l.custo)}</td>
                    <td className={`whitespace-nowrap text-right ${l.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{fmtMoeda(l.lucro)}</td>
                    <td className="text-right">{l.fila}ª</td>
                    <td className="text-right">
                      {c ? (
                        <>
                          {c.uf.posicao}º <span className="text-xs text-zinc-500">p{c.uf.pagina}</span>
                        </>
                      ) : '—'}
                    </td>
                    <td className="text-right">{c ? `${c.cidade.posicao}º` : '—'}</td>
                    <td className="text-right">{c ? `${c.brasil.posicao}º` : '—'}</td>
                    <td className="whitespace-nowrap">
                      {(() => {
                        const x = extras.porBolao.get(String(l.id));
                        if (!x) return '—';
                        const v = x.visibilidade ? VIS[x.visibilidade] : null;
                        return (
                          <>
                            {v ? <span className={`rounded px-1.5 py-0.5 text-xs ${v[1]}`}>{v[0]}</span> : null}
                            <span className="ml-1 text-xs text-zinc-500">no ar há {x.tempoNoAr}</span>
                          </>
                        );
                      })()}
                    </td>
                    <td className="text-right">
                      {(() => {
                        const ch = extras.porBolao.get(String(l.id))?.chance;
                        return ch ? <span title={`${ch.n} bolões parecidos${ch.base === 'todas' ? ' (todas as faixas de cota)' : ''}`}>{fmtPct(ch.chance)}</span> : '—';
                      })()}
                    </td>
                    <td className="whitespace-nowrap">
                      {l.estornado ? 'estornado' : l.status === 'a_venda' ? 'à venda' : l.status === 'esgotado' ? 'esgotou' : `encerrado${l.disponiveis ? `, sobrou ${l.disponiveis}` : ''}`}{' '}
                      {d.pelaVitrine ? null : <EstornoBotao id={l.id} estornado={l.estornado} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {d.linhas.length === 0 ? <p className="py-6 text-center text-sm text-zinc-500">Nenhum bolão no período.</p> : null}
        </div>
        <p className="text-xs text-zinc-500">
          Colocação: atual para bolões à venda (regra fila + chegada sobre a vitrine), na entrada para os demais. Balcão = cotas impressas no TFL (contam como vendidas e geram tarifa).{' '}
          <Link className="link" href="/minha/financeiro">Ver financeiro</Link>
        </p>
      </section>
    </div>
  );
}
