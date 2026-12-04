import { AvisoNotificacoes } from '@/components/AvisoNotificacoes';
import Link from 'next/link';
import { TituloCartao } from '@/components/TituloCartao';
import { diaSP, MODALIDADES } from '@radar/core';
import { BuscaLoterica } from '@/components/BuscaLoterica';
import { Contagem } from '@/components/Contagem';
import { Kpi } from '@/components/Kpi';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtAtraso, fmtDataLonga, fmtHora, fmtInt, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { painelInicio } from '@/lib/inicio';
import { rankingPeriodo } from '@/lib/servico';

export const dynamic = 'force-dynamic';

/** Barra fina de progresso (vendido, franquia). */
function Barra({ fracao, alerta = false }: { fracao: number; alerta?: boolean }) {
  const p = Math.max(0, Math.min(1, fracao));
  return (
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
      <span className={`block h-full rounded-full ${alerta ? 'bg-amber-500' : 'bg-sky-600 dark:bg-sky-400'}`} style={{ width: `${(p * 100).toFixed(1)}%` }} />
    </span>
  );
}

const ATALHOS: [string, string, string][] = [
  ['/minha/cronometro', 'Cronômetro', 'fila pronta, alerta 2 min antes'],
  ['/minha/sugestoes', 'Sugestões', 'divisão da franquia'],
  ['/ao-vivo', 'Ao vivo', 'chegada na abertura'],
  ['/minha/midias', 'Mídias', 'resultado e premiados'],
  ['/mercado', 'Monitoramento', 'vitrine e previsão'],
  ['/minha/simulador', 'Simulador de posição', 'página provável'],
];

export default async function Inicio() {
  const fonte = fonteDeDados();
  const [p, ctx, aberturas, ranking] = await Promise.all([painelInicio(fonte), contexto(), fonte.aberturas(), rankingPeriodo(fonte, { semanas: 1, criterio: 'mais_aberturas' })]);
  const recentes = [...aberturas].sort((a, b) => b.t0.getTime() - a.t0.getTime()).slice(0, 6);
  const h = p.hoje;
  const diaHoje = diaSP(p.agora);

  return (
    <div className="space-y-6">
      {/* cabeçalho: a loja (é ela o assunto da tela) e a próxima abertura */}
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <p className="text-[13px] capitalize text-zinc-500 dark:text-zinc-400">{fmtDataLonga(p.agora)}</p>
          <h1 className="mt-1 text-[24px] leading-tight sm:text-[28px]">{p.loja ? p.loja.nome : 'Início'}</h1>
          {p.loja ? (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              {p.loja.cidade ? <span>{`${p.loja.cidade}/${p.loja.uf}`}</span> : null}
              <Link className="link" href={`/lotericas/${p.loja.codigoCaixa}`}>
                Raio-X da loja
              </Link>
              {h?.origem === 'vitrine' ? <span className="selo">estimativa pela vitrine</span> : null}
            </p>
          ) : (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Cadastre a sua lotérica na conta para ver os seus números aqui.</p>
          )}
        </div>
        <div className="flex items-stretch gap-5">
          <div>
            <p className="rotulo">{p.abertura.emAndamento ? 'Abertura em andamento desde' : 'Próxima abertura'}</p>
            <p className="visor mt-1 text-[26px] font-semibold leading-none">{fmtHora(p.abertura.t0).slice(0, 5)}</p>
          </div>
          <span aria-hidden className="w-px bg-zinc-200 dark:bg-zinc-800" />
          <div>
            <p className="rotulo">{p.abertura.emAndamento ? 'Acompanhe' : 'Faltam'}</p>
            <div className="mt-1 leading-none [&_.visor]:text-[26px]">
              {p.abertura.emAndamento ? (
                <Link href="/ao-vivo" className="link text-base">
                  ao vivo
                </Link>
              ) : (
                <Contagem alvo={p.abertura.t0.toISOString()} alertaEm={2 * 60_000} agora={p.agora.toISOString()} />
              )}
            </div>
          </div>
        </div>
      </header>
      {ctx ? <AvisoNotificacoes /> : null}

      {/* a sua lotérica hoje */}
      {h ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Kpi rotulo="Bolões à venda" valor={fmtInt(h.aVenda)} detalhe={(() => {
              const n = h.porModalidade.reduce((s, l) => s + l.boloes, 0);
              return `${fmtInt(n)} ${n === 1 ? 'inserido' : 'inseridos'} hoje`;
            })()} destaque />
          <Kpi
            rotulo="Cotas vendidas"
            valor={
              <>
                {fmtInt(h.cotasVendidas)}
                <span className="text-sm text-zinc-500">/{fmtInt(h.cotasTotal)}</span>
              </>
            }
            detalhe={
              <>
                {h.cotasTotal ? fmtPct(h.cotasVendidas / h.cotasTotal) : '—'} do total
                <Barra fracao={h.cotasTotal ? h.cotasVendidas / h.cotasTotal : 0} />
              </>
            }
          />
          <Kpi rotulo="Recebido hoje" valor={fmtMoeda(h.recebido)} detalhe={h.origem === 'banco' ? 'internet + balcão' : 'só internet (vitrine)'} />
          <Kpi rotulo="Resultado hoje" valor={fmtMoeda(h.lucro)} negativo={h.lucro < 0} detalhe="tarifa − sobra + comissão (parcial)" />
          <Kpi
            rotulo="Franquia de hoje"
            valor={fmtMoeda(h.franquia.usado)}
            detalhe={
              <>
                de {fmtMoeda(h.franquia.limite)} · resta {fmtMoeda(h.franquia.disponivel)}
                <Barra fracao={h.franquia.limite ? h.franquia.usado / h.franquia.limite : 0} alerta={h.franquia.limite > 0 && h.franquia.usado / h.franquia.limite > 0.9} />
              </>
            }
          />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="cartao min-w-0 lg:col-span-3">
          <TituloCartao icone="bilhete" tom="verde" titulo="Seus bolões hoje" subtitulo="Inseridos hoje na vitrine da CAIXA, loteria por loteria" acao={{ href: '/minha/boloes', texto: 'Bolões MKP' }} />
          {h?.porModalidade.length ? (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Loteria</th>
                    <th className="text-right">Bolões</th>
                    <th className="text-right">Vendidas</th>
                    <th className="w-1/4">Vendido</th>
                    <th className="text-right">Recebido</th>
                    <th className="text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {h.porModalidade.map((l) => (
                    <tr key={`${l.modalidade}${l.concurso}`}>
                      <td className="whitespace-nowrap">
                        <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: MODALIDADES[l.modalidade].cor }} />
                        <span className="font-medium">{NOME_MODALIDADE[l.modalidade]}</span> <span className="tabular text-xs text-zinc-500">{l.concurso}</span>
                      </td>
                      <td className="tabular text-right">
                        {l.aVenda}
                        <span className="text-zinc-400">/{l.boloes}</span>
                      </td>
                      <td className="tabular text-right">
                        {fmtInt(l.cotasVendidas)}
                        <span className="text-zinc-400">/{fmtInt(l.cotasTotal)}</span>
                      </td>
                      <td>
                        <Barra fracao={l.cotasTotal ? l.cotasVendidas / l.cotasTotal : 0} />
                      </td>
                      <td className="tabular text-right">{fmtMoeda(l.recebido)}</td>
                      <td className={`tabular text-right ${l.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmtMoeda(l.lucro)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">{p.loja ? 'Nenhum bolão da sua lotérica inserido hoje.' : 'Sem lotérica cadastrada.'}</p>
          )}
        </section>

        <section className="cartao min-w-0 lg:col-span-2">
          <TituloCartao icone="atividade" titulo="Mercado agora" subtitulo="Concursos à venda na vitrine neste momento" acao={{ href: '/mercado', texto: 'Monitoramento' }} />
          {p.mercado.length ? (
            <ul className="-mx-5 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {p.mercado.slice(0, 6).map((c) => (
                <li key={c.concurso.chave}>
                  <Link href={`/mercado?concurso=${encodeURIComponent(c.concurso.chave)}`} className="block px-5 py-2.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">
                        <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: MODALIDADES[c.concurso.modalidade].cor }} />
                        {NOME_MODALIDADE[c.concurso.modalidade]} <span className="tabular text-xs text-zinc-500">{c.concurso.concurso}</span>
                      </span>
                      <span className="visor text-sm font-medium">{fmtMoeda(c.retrato.valor)}</span>
                    </div>
                    <div className="mt-0.5 flex justify-between gap-2 text-xs text-zinc-500">
                      <span>
                        {fmtInt(c.retrato.boloes)} bolões · {fmtInt(c.retrato.lotericas)} lotéricas
                      </span>
                      <span>
                        {c.retrato.ritmoPorMinuto.toString().replace('.', ',')} cotas/min · {fmtPct(c.retrato.pctEsgotado)} esgotado
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum concurso à venda agora.</p>
          )}
        </section>
      </div>

      {p.premios.length ? (
        <section className="cartao">
          <TituloCartao icone="trofeu" tom="violeta" titulo="Próximos prêmios" subtitulo="Estimativa da CAIXA no resultado anterior de cada loteria" acao={{ href: '/calendario', texto: 'Calendário' }} />
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Loteria</th>
                  <th>Sorteio</th>
                  <th className="text-right">Prêmio estimado</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {p.premios.slice(0, 8).map((x) => (
                  <tr key={x.modalidade}>
                    <td className="whitespace-nowrap">
                      <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: MODALIDADES[x.modalidade].cor }} />
                      <span className="font-medium">{NOME_MODALIDADE[x.modalidade]}</span> <span className="tabular text-xs text-zinc-500">{x.concurso}</span>
                    </td>
                    <td className="tabular text-zinc-600 dark:text-zinc-400">{x.dia ? x.dia.split('-').reverse().join('/') : 'a confirmar'}</td>
                    <td className="tabular text-right font-semibold">{fmtMoeda(x.valor)}</td>
                    <td className="w-0 whitespace-nowrap text-xs text-amber-700 dark:text-amber-300">{x.acumulou ? 'acumulou' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <section className="cartao">
          <TituloCartao icone="calendario" tom="ocre" titulo="Sorteios de hoje" acao={{ href: '/calendario', texto: 'Calendário' }} />
          {p.sorteios.sorteios.length ? (
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {p.sorteios.sorteios.map((s) => (
                <li key={s.modalidade} className="flex items-baseline justify-between gap-2 py-1.5">
                  <span>
                    <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[3px] align-middle" style={{ background: MODALIDADES[s.modalidade].cor }} />
                    {NOME_MODALIDADE[s.modalidade]}
                    {s.especial ? <span className="selo ml-1.5 border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">{s.especial}</span> : null}
                  </span>
                  <span className="tabular text-right text-xs text-zinc-500">
                    {(() => {
                      const pr = p.premios.find((x) => x.modalidade === s.modalidade && x.dia === diaHoje);
                      return pr ? <span className="mr-2 font-medium text-zinc-900 dark:text-zinc-100">{fmtMoeda(pr.valor)}</span> : null;
                    })()}
                    sorteio {fmtHora(s.sorteioEm).slice(0, 5)} · abre {fmtHora(s.aberturaEm).slice(0, 5)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Sem sorteios hoje.</p>
          )}
          {p.sorteios.avisos.length ? <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{p.sorteios.avisos.join(' · ')}</p> : null}
        </section>

        {p.site ? (
          <section className="cartao">
            <TituloCartao icone="site" tom="azul" titulo="Site da sua lotérica" subtitulo="Visitas e cliques dos últimos 7 dias" acao={{ href: '/minha/site', texto: p.site.feitos === p.site.itens.length ? 'Editar' : 'Completar' }} />
            {p.metricasSite ? (
              <dl className="mb-3 grid grid-cols-3 gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
                {(
                  [
                    ['visitas', p.metricasSite.visitas],
                    ['pessoas', p.metricasSite.pessoas],
                    ['cliques p/ comprar', p.metricasSite.whatsapp + p.metricasSite.caixa],
                  ] as const
                ).map(([t, v]) => (
                  <div key={t}>
                    <dd className="visor text-lg font-semibold leading-tight">{fmtInt(v)}</dd>
                    <dt className="text-[12px] text-zinc-500">{t}</dt>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="mb-2 text-xs text-zinc-500">
              Últimos 7 dias · {p.site.feitos} de {p.site.itens.length} itens preenchidos
              {p.site.site ? (
                <>
                  {' · '}
                  <Link className="link" href={`/${p.site.site.slug}`}>
                    /{p.site.site.slug}
                  </Link>
                </>
              ) : null}
            </p>
            <ul className="space-y-1 text-sm">
              {p.site.itens.map(([t, ok]) => (
                <li key={t} className="flex items-baseline justify-between gap-2">
                  <span className={ok ? '' : 'text-zinc-500'}>{t}</span>
                  <span className={`text-xs ${ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-400'}`}>{ok ? 'feito' : 'falta'}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="cartao">
          <TituloCartao icone="grade" titulo="Atalhos" />
          <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
            {ATALHOS.map(([href, t, d]) => (
              <li key={href}>
                <Link href={href} className="group flex items-baseline justify-between gap-3 py-1.5">
                  <span className="font-medium text-sky-700 group-hover:underline dark:text-sky-300">{t}</span>
                  <span className="truncate text-xs text-zinc-500">{d}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Raio-X de Abertura (some no modo resumo) */}
      <section className="so-analista cartao space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <TituloCartao
            className="max-w-3xl flex-1"
            icone="radar"
            titulo="Raio-X de Abertura"
            subtitulo="Para qualquer lotérica: quantas aberturas pegou na semana, a que horas entrou o 1º bolão e em que colocação ficou na cidade, no estado e no Brasil."
          />
          <BuscaLoterica />
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="min-w-0 lg:col-span-3">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="rotulo">Quem mais abriu nesta semana (Brasil)</h3>
              <Link href="/ranking" className="link text-sm">
                ranking completo
              </Link>
            </div>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Lotérica</th>
                    <th className="text-right">Aberturas</th>
                    <th className="text-right">Atraso mediano</th>
                    <th className="text-right">Pág. 1 (UF)</th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.linhas.slice(0, 8).map((l) => (
                    <tr key={l.loterica.codigoCaixa} className={p.loja?.codigoCaixa === l.loterica.codigoCaixa ? 'bg-sky-50/70 dark:bg-sky-400/[0.07]' : ''}>
                      <td className="tabular text-zinc-500">{l.posicao}</td>
                      <td>
                        <Link className="link" href={`/lotericas/${l.loterica.codigoCaixa}`}>
                          {l.loterica.nome}
                        </Link>
                        <span className="ml-1 text-xs text-zinc-500">
                          {l.loterica.cidade}/{l.loterica.uf}
                        </span>
                      </td>
                      <td className="tabular text-right">
                        {l.participacoes}/{l.aberturasOcorridas}
                      </td>
                      <td className="tabular text-right">{fmtAtraso(l.atrasoMedianoS)}</td>
                      <td className="tabular text-right">{fmtPct(l.pctPagina1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="min-w-0 lg:col-span-2">
            <h3 className="rotulo mb-2">Últimas aberturas</h3>
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {recentes.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                  <Link className="link" href={`/aberturas/${a.id}`}>
                    {NOME_MODALIDADE[a.modalidade]} {a.concurso}
                  </Link>
                  <span className="tabular text-xs text-zinc-500">
                    {fmtDataLonga(a.t0)} · T0 {fmtHora(a.t0)}
                  </span>
                </li>
              ))}
            </ul>
            {p.loja ? (
              <Link className="link mt-3 inline-block text-sm" href={`/ao-vivo?uf=${p.loja.uf}&destaque=${p.loja.codigoCaixa}`}>
                Acompanhar a próxima abertura ao vivo →
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
