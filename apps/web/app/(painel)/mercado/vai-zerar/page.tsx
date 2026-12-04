import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { MODALIDADES, prazoDeCadastro, textoAcertoZerar, type AcertoZerar, type RecomendacaoAbrir, type VereditoZerar } from '@radar/core';
import { AtualizarSozinho } from '@/components/AtualizarSozinho';
import { Contagem } from '@/components/Contagem';
import { Grafico } from '@/components/Grafico';
import { IconeMenu } from '@/components/moldura/IconeMenu';
import { textoSobreCor } from '@/lib/cor';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtHora, fmtInt, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { vaiZerar } from '@/lib/mercado';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vai zerar?' };

const VEREDITO: Record<VereditoZerar, { titulo: string; cor: string }> = {
  'deve-zerar': { titulo: 'Deve zerar', cor: 'text-emerald-700 dark:text-emerald-400' },
  'em-aberto': { titulo: 'Em aberto', cor: 'text-amber-700 dark:text-amber-300' },
  'deve-sobrar': { titulo: 'Deve sobrar', cor: 'text-rose-700 dark:text-rose-400' },
  'ainda-cedo': { titulo: 'Ainda cedo', cor: 'text-zinc-600 dark:text-zinc-400' },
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
      <CabecalhoPagina titulo="Vai zerar?">
        Previsão de fechamento de cada concurso à venda, comparando com concursos parecidos na mesma altura da janela de vendas. Leitura de {fmtDataCurta(r.agora)} {fmtHora(r.agora)} ·{' '}
        <AtualizarSozinho segundos={60} />
      </CabecalhoPagina>

      {r.itens.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {r.itens.map(({ concurso: c, fracao, estado, previsao: p, backtest: b, ritmoPorHora, avaliacao: a, historico: h, evolucao: ev, porMinuto: pm, acerto }) => {
            const v = VEREDITO[a.veredito];
            return (
              <section key={c.chave} className="cartao space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: MODALIDADES[c.modalidade].cor, color: textoSobreCor(MODALIDADES[c.modalidade].cor) }}
                    >
                      <IconeMenu nome="medidor" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold leading-snug">
                        {NOME_MODALIDADE[c.modalidade]} <span className="tabular text-sm text-zinc-500">{c.concurso}</span>
                      </h2>
                      {c.fechaEm ? (
                        <p className="text-xs text-zinc-500">
                          fecha {fmtDataCurta(c.fechaEm)} às {fmtHora(c.fechaEm).slice(0, 5)} ·{' '}
                          <span className="[&>span]:!text-xs [&_span]:!text-xs">
                            <Contagem alvo={c.fechaEm.toISOString()} rotulo="faltam" agora={r.agora.toISOString()} />
                          </span>
                        </p>
                      ) : null}
                      {c.fechaEm
                        ? (() => {
                            const p = prazoDeCadastro(c.fechaEm, r.agora, r.config.cadastroMin);
                            return (
                              <p className="text-xs text-zinc-500" title="Regra inferida: a CAIXA para de aceitar bolão novo antes do fechamento das cotas; confirmar no portal">
                                cadastro de bolão até {fmtHora(p.ate).slice(0, 5)}
                                {p.faltaMin !== null ? (
                                  <>
                                    {' '}·{' '}
                                    <span className="[&>span]:!text-xs [&_span]:!text-xs">
                                      <Contagem alvo={p.ate.toISOString()} rotulo="faltam" agora={r.agora.toISOString()} />
                                    </span>
                                  </>
                                ) : (
                                  <span className="font-medium text-rose-700 dark:text-rose-400"> · prazo encerrado</span>
                                )}
                              </p>
                            );
                          })()
                        : null}
                    </div>
                  </div>
                  <span className={`ml-auto text-right text-[15px] leading-tight font-semibold ${v.cor}`}>
                    <span className="rotulo block font-normal">veredito</span>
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
                    <span className="block h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{ width: `${Math.round(Math.min(1, fracao) * 100)}%` }} />
                  </span>
                </div>

                {acerto ? <AcertoDosAlertas mercado={acerto.mercado} loja={acerto.loja} nomeLoja={r.loja?.nome ?? null} /> : null}

                {ev && ev.pontos.length >= 2 ? (
                  <details className="so-analista text-sm" open={ev.firme === false}>
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
                      Como a previsão mudou hoje{' '}
                      {ev.firme === null ? null : <span className={`selo ml-1 ${ev.firme ? 'faixa-pag1' : 'faixa-pag2-3'}`}>{ev.firme ? 'firme' : 'ainda mudando'}</span>}
                      {ev.ultimaMudanca !== null && ev.ultimaMudanca !== 0 ? <span className="ml-2 text-xs">última leitura: {ev.ultimaMudanca > 0 ? '+' : '−'}{fmtMoeda(Math.abs(ev.ultimaMudanca))} de sobra</span> : null}
                    </summary>
                    <div className="mt-2">
                      <Grafico
                        titulo="R$ que deve sobrar (previsto e faixa de 80%)"
                        rotulos={ev.pontos.map((x) => fmtHora(x.em).slice(0, 5))}
                        series={[
                          { nome: 'previsto', valores: ev.pontos.map((x) => Math.round(x.valorSobra.previsto)), cor: 'text-sky-600' },
                          { nome: 'máximo', valores: ev.pontos.map((x) => Math.round(x.valorSobra.max)), cor: 'text-zinc-400' },
                          { nome: 'mínimo', valores: ev.pontos.map((x) => Math.round(x.valorSobra.min)), cor: 'text-zinc-300' },
                        ]}
                      />
                      <p className="text-xs text-zinc-500">A mesma previsão refeita em horários anteriores de hoje. Firme = as 3 últimas ficaram a até 15% uma da outra.</p>
                    </div>
                  </details>
                ) : null}

                {pm && pm.leituras.length >= 3 ? (
                  <details className="text-sm" open={pm.firme === false}>
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
                      Minuto a minuto (últimos {pm.leituras.length} min){' '}
                      {pm.firme === null ? null : <span className={`selo ml-1 ${pm.firme ? 'faixa-pag1' : 'faixa-pag2-3'}`}>{pm.firme ? 'firme' : 'mudando'}</span>}
                      {pm.direcao && pm.direcao !== 'estavel' ? (
                        <span className="ml-2 text-xs">sobra prevista {pm.direcao === 'sobe' ? 'subindo' : 'caindo'} ({pm.direcao === 'sobe' ? '+' : '−'}{fmtMoeda(Math.abs(pm.leituras[pm.leituras.length - 1]!.previsto - pm.leituras[0]!.previsto))})</span>
                      ) : null}
                    </summary>
                    <div className="mt-2">
                      <Grafico
                        titulo="R$ que deve sobrar, refeito a cada minuto"
                        rotulos={pm.leituras.map((x) => fmtHora(x.em).slice(0, 5))}
                        series={[{ nome: 'previsto', valores: pm.leituras.map((x) => Math.round(x.previsto)), cor: 'text-sky-600' }]}
                      />
                      <p className="tabular mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                        {pm.leituras.slice(-5).map((x) => (
                          <span key={x.em.getTime()}>
                            {fmtHora(x.em).slice(0, 5)} {fmtMoeda(x.previsto)}
                            {x.variacao ? <span className="text-zinc-500"> ({x.variacao > 0 ? '+' : '−'}{fmtMoeda(Math.abs(x.variacao))})</span> : null}
                          </span>
                        ))}
                      </p>
                      <p className="text-xs text-zinc-500">A mesma previsão refeita em cada minuto. Firme = as 5 últimas leituras a até 15% uma da outra; mudando = ainda vale esperar antes de decidir.</p>
                    </div>
                  </details>
                ) : null}

                {p?.sobraPorFaixa.some((f) => f.pctSobra !== null) ? (
                  <details className="so-analista text-sm">
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">Sobra por faixa de cota nos concursos parecidos</summary>
                    <div className="overflow-x-auto">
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
                    </div>
                  </details>
                ) : null}

                {h && h.tamanho.linhas.some((l) => l.boloes > 0) ? (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
                      Tamanho que vende: últimos 30 dias ({fmtInt(h.tamanho.concursos)} concursos){h.tamanho.melhor ? <> · vende mais: <strong>{h.tamanho.melhor}</strong></> : null}
                    </summary>
                    <div className="mt-2 overflow-x-auto">
                    <table className="tabela whitespace-nowrap">
                      <thead>
                        <tr>
                          <th>Cota (sem tarifa)</th>
                          <th className="text-right">Bolões</th>
                          <th className="text-right">Vendido</th>
                          <th className="text-right">Esgotaram</th>
                          <th className="text-right">Sobra</th>
                        </tr>
                      </thead>
                      <tbody>
                        {h.tamanho.linhas.map((l) => (
                          <tr key={l.faixa} className={l.faixa === h.tamanho.melhor ? 'font-semibold' : undefined}>
                            <td>{l.faixa}</td>
                            <td className="tabular text-right">{fmtInt(l.boloes)}</td>
                            <td className="tabular text-right">{fmtPct(l.pctVendido)}</td>
                            <td className="tabular text-right">{fmtPct(l.pctEsgotou)}</td>
                            <td className="tabular text-right">{l.boloes ? `${fmtMoeda(l.valorSobra)} (${fmtPct(l.pctSobraValor)})` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </details>
                ) : null}

                {h && h.horario.cotasTotalMedia > 0 ? (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
                      Horário de venda: 24 h antes do fechamento (últimos {fmtInt(h.horario.concursos)}) · mais fortes:{' '}
                      <strong>{h.horario.maisFortes.map((x) => `${String(x.horaInicio).padStart(2, '0')}h`).join(', ') || '—'}</strong>
                    </summary>
                    <div className="mt-2 flex h-24 items-end gap-px" role="img" aria-label="Cotas vendidas por hora nas 24 horas antes do fechamento">
                      {[...h.horario.horas].reverse().map((x) => {
                        const max = Math.max(...h.horario.horas.map((y) => y.cotasMedia), 1);
                        return (
                          <span
                            key={x.horasAntes}
                            title={`${String(x.horaInicio).padStart(2, '0')}h às ${String((x.horaInicio + 1) % 24).padStart(2, '0')}h: ${fmtInt(Math.round(x.cotasMedia))} cotas por concurso (${fmtPct(x.pct)})`}
                            className={`block flex-1 rounded-t-sm ${x.forte ? 'bg-sky-600 dark:bg-sky-400' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                            style={{ height: `${Math.max(2, Math.round((x.cotasMedia / max) * 100))}%` }}
                          />
                        );
                      })}
                    </div>
                    <div className="tabular mt-1 flex justify-between text-[11px] text-zinc-500">
                      <span>{String(h.horario.horas.at(-1)!.horaInicio).padStart(2, '0')}h (24 h antes)</span>
                      <span>fechamento</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">Média de {fmtInt(Math.round(h.horario.cotasTotalMedia))} cotas vendidas por concurso nessas 24 h. Bolão novo perto das horas fortes tem mais tempo de vitrine quando a procura sobe.</p>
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
      <details className="cartao text-sm">
        <summary className="cursor-pointer font-medium">Como o veredito é decidido</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-zinc-600 dark:text-zinc-300">
          <li>Ainda cedo: antes de {fmtPct(r.config.veredito.cedo)} da janela de vendas. Firme a partir de {fmtPct(r.config.veredito.firme)}.</li>
          <li>Deve zerar (bom para abrir): em {fmtPct(r.config.veredito.zera)} ou mais dos concursos parecidos o que está à venda teria vendido.</li>
          <li>
            Deve sobrar: só em {fmtPct(r.config.veredito.sobra)} ou menos zeraria; evite abrir quando a sobra prevista passa de {fmtPct(r.config.veredito.evitar)} do R$ à venda.
          </li>
          <li>
            Prazo de cadastro: {r.config.cadastroMin} min antes do fechamento das cotas (regra inferida; muda em RADAR_LIMITES_ZERAR, chave cadastroMin).
          </li>
          <li>
            Alerta &quot;pode zerar&quot;: só nas {r.config.alerta.janelaH} h finais e quando a previsão se mantém por {r.config.alerta.manterMin} min seguidos. O &quot;acertou X de Y&quot; refaz o
            alerta, com a mesma regra, nos últimos concursos fechados da loteria: acertou quando, depois do aviso, vendeu ao menos as cotas que estavam à venda.
          </li>
        </ul>
        <p className="mt-2 text-xs text-zinc-500">Quem instala o sistema pode mudar esses números em RADAR_LIMITES_ZERAR. O acerto do modelo em concursos passados aparece em cada loteria (backtest).</p>
        {r.config.erros.length ? <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Configuração ignorada: {r.config.erros.join('; ')}.</p> : null}
      </details>
      <p className="text-xs text-zinc-500">
        Estimativa a partir das leituras da vitrine pública e de concursos fechados parecidos (mesma loteria, mesma altura da janela). Não é garantia: o resultado de cada concurso depende do que as lotéricas ainda vão
        colocar à venda.
      </p>
    </div>
  );
}

/**
 * "Acertou X de Y": os dois alertas "pode zerar" refeitos nos concursos fechados da loteria (mesma regra do worker).
 * Acertou = depois do aviso, vendeu ao menos as cotas que estavam à venda.
 */
function AcertoDosAlertas({ mercado, loja, nomeLoja }: { mercado: AcertoZerar; loja: AcertoZerar | null; nomeLoja: string | null }) {
  const linhas: [string, AcertoZerar][] = [['Alerta do mercado', mercado], ...(loja && nomeLoja ? [[`Alerta dos bolões da ${nomeLoja}`, loja] as [string, AcertoZerar]] : [])];
  if (!linhas.some(([, x]) => x.concursos > 0)) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-zinc-200 pt-3 text-[13px] dark:border-zinc-800">
      {linhas.map(([rotulo, x]) => (
        <div key={rotulo} className="contents">
          <dt className="text-zinc-500">{rotulo}</dt>
          <dd>
            {x.avisos ? (
              <>
                <strong className="tabular">
                  acertou {x.acertos} de {x.avisos}
                </strong>{' '}
                <span className="text-zinc-500">
                  {x.avisos === 1 ? 'vez' : 'vezes'} nos últimos {x.concursos} concursos fechados
                </span>
              </>
            ) : (
              <span className="text-zinc-500">{textoAcertoZerar(x)}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
