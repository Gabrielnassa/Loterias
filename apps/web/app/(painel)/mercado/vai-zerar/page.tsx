import Link from 'next/link';
import type { RecomendacaoAbrir, VereditoZerar } from '@radar/core';
import { AtualizarSozinho } from '@/components/AtualizarSozinho';
import { Contagem } from '@/components/Contagem';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtHora, fmtInt, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { vaiZerar } from '@/lib/mercado';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vai zerar?' };

const VEREDITO: Record<VereditoZerar, { titulo: string; cor: string }> = {
  'deve-zerar': { titulo: 'Deve zerar', cor: 'border-emerald-500/60 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200' },
  'em-aberto': { titulo: 'Em aberto', cor: 'border-amber-500/60 bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200' },
  'deve-sobrar': { titulo: 'Deve sobrar', cor: 'border-rose-500/60 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200' },
  'ainda-cedo': { titulo: 'Ainda cedo', cor: 'border-zinc-400/60 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' },
};

const RECOMENDACAO: Record<RecomendacaoAbrir, string> = {
  'bom-para-abrir': 'Bom momento para abrir mais bolão',
  'com-cuidado': 'Abrir com cuidado (formatos que costumam esgotar)',
  evitar: 'Melhor não abrir mais bolão neste concurso',
};

/**
 * Vai zerar? Para cada concurso à venda: a previsão de fechamento por concursos parecidos virou um veredito
 * (deve zerar / em aberto / deve sobrar / ainda cedo) e uma recomendação para quem pensa em abrir mais bolão.
 */
export default async function VaiZerar() {
  const r = await vaiZerar(fonteDeDados());
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl">Vai zerar?</h1>
        <p className="text-sm text-zinc-500">
          Previsão de fechamento de cada concurso à venda, comparando com concursos parecidos na mesma altura da janela de vendas. Leitura de {fmtDataCurta(r.agora)} {fmtHora(r.agora)} ·{' '}
          <AtualizarSozinho segundos={60} />
        </p>
      </div>

      {r.itens.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {r.itens.map(({ concurso: c, fracao, estado, previsao: p, backtest: b, ritmoPorHora, avaliacao: a }) => {
            const v = VEREDITO[a.veredito];
            return (
              <section key={c.chave} className="cartao space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {NOME_MODALIDADE[c.modalidade]} <span className="tabular text-sm text-zinc-500">{c.concurso}</span>
                    </h2>
                    {c.fechaEm ? (
                      <p className="text-xs text-zinc-500">
                        fecha {fmtDataCurta(c.fechaEm)} às {fmtHora(c.fechaEm).slice(0, 5)} ·{' '}
                        <span className="[&>span]:!text-xs [&_span]:!text-xs">
                          <Contagem alvo={c.fechaEm.toISOString()} rotulo="faltam" />
                        </span>
                      </p>
                    ) : null}
                  </div>
                  <span className={`rounded-md border px-3 py-1.5 text-sm font-bold uppercase tracking-wide ${v.cor}`} style={{ fontStretch: '112%' }}>
                    {v.titulo}
                  </span>
                </div>

                <p className="text-sm">
                  <strong>{RECOMENDACAO[a.recomendacao]}.</strong> <span className="text-zinc-600 dark:text-zinc-400">{a.explicacao}</span>
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <div className="rotulo">Chance de zerar</div>
                    <div className="visor text-xl font-semibold">{a.chanceZerar === null ? '—' : fmtPct(a.chanceZerar)}</div>
                  </div>
                  <div>
                    <div className="rotulo">À venda agora</div>
                    <div className="visor text-xl font-semibold">{fmtInt(estado.cotasAVenda)}</div>
                    <div className="text-xs text-zinc-500">cotas · {fmtMoeda(estado.valorAVenda)}</div>
                  </div>
                  <div>
                    <div className="rotulo">Deve sobrar</div>
                    <div className="visor text-xl font-semibold">{p ? fmtInt(Math.round(p.cotasSobra.previsto)) : '—'}</div>
                    <div className="text-xs text-zinc-500">{p ? `${fmtInt(Math.round(p.cotasSobra.min))} a ${fmtInt(Math.round(p.cotasSobra.max))} cotas · ${fmtPct(a.pctValorSobra)} do R$` : 'sem previsão'}</div>
                  </div>
                  <div>
                    <div className="rotulo">Ritmo</div>
                    <div className="visor text-xl font-semibold">{fmtInt(ritmoPorHora)}</div>
                    <div className="text-xs text-zinc-500">cotas/h{p?.minimoParaZerar ? ` · precisa ${fmtInt(Math.round(p.minimoParaZerar.cotasPorHora))}/h` : ''}</div>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-zinc-500">
                    <span>janela de vendas: {fmtPct(fracao)} percorrida ({a.maturidade === 'firme' ? 'previsão firme' : 'previsão ainda cedo'})</span>
                    {b ? (
                      <span>
                        acertou a faixa em {b.acertos} de {b.n} concursos
                      </span>
                    ) : null}
                  </div>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <span className="block h-full rounded-full bg-sky-600 dark:bg-[#b8ef3d]" style={{ width: `${Math.round(Math.min(1, fracao) * 100)}%` }} />
                  </span>
                </div>

                {p?.sobraPorFaixa.some((f) => f.pctSobra !== null) ? (
                  <details className="so-analista text-sm">
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">Tamanho que vende: quanto sobrou por faixa de cota nos parecidos</summary>
                    <table className="tabela mt-2">
                      <thead>
                        <tr>
                          <th>Cota (sem tarifa)</th>
                          <th className="text-right">Sobrou</th>
                          <th className="text-right">vs. a mais barata</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.sobraPorFaixa.map((f) => (
                          <tr key={f.faixa}>
                            <td>{f.faixa}</td>
                            <td className="tabular text-right">{fmtPct(f.pctSobra)}</td>
                            <td className="tabular text-right">{f.relativa === null ? '—' : `${f.relativa.toFixed(1).replace('.', ',')}×`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                ) : null}

                <div className="flex flex-wrap gap-3 text-sm">
                  <Link className="link" href={`/mercado?concurso=${encodeURIComponent(c.chave)}`}>
                    detalhe no Monitoramento
                  </Link>
                  <Link className="link" href="/minha/sugestoes">
                    sugestões de formato
                  </Link>
                  {a.veredito === 'em-aberto' || a.veredito === 'ainda-cedo' ? <span className="text-xs text-zinc-500">vale olhar de novo em 15 a 30 minutos</span> : null}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <p className="cartao text-sm text-zinc-500">Nenhum concurso à venda agora (ou ainda sem histórico para prever).</p>
      )}
      <p className="text-xs text-zinc-500">
        Estimativa a partir das leituras da vitrine pública e de concursos fechados parecidos (mesma loteria, mesma altura da janela). Não é garantia: o resultado de cada concurso depende do que as lotéricas ainda vão
        colocar à venda.
      </p>
    </div>
  );
}
