import Link from 'next/link';
import { BuscaLoterica } from '@/components/BuscaLoterica';
import { Contagem } from '@/components/Contagem';
import { Kpi } from '@/components/Kpi';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtAtraso, fmtDataLonga, fmtHora, fmtInt, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { painelInicio } from '@/lib/inicio';
import { rankingPeriodo } from '@/lib/servico';

export const dynamic = 'force-dynamic';

function saudacao(agora: Date): string {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(agora));
  return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

/** Barra fina de progresso (vendido, franquia). */
function Barra({ fracao, alerta = false }: { fracao: number; alerta?: boolean }) {
  const p = Math.max(0, Math.min(1, fracao));
  return (
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
      <span className={`block h-full rounded-full ${alerta ? 'bg-amber-500' : 'bg-sky-600 dark:bg-[#b8ef3d]'}`} style={{ width: `${(p * 100).toFixed(1)}%` }} />
    </span>
  );
}

const ATALHOS: [string, string, string][] = [
  ['/minha/cronometro', 'Cronômetro', 'fila pré-montada e alerta 2 min antes'],
  ['/minha/sugestoes', 'Sugestões', 'como dividir a franquia de amanhã'],
  ['/ao-vivo', 'Ao vivo', 'ordem de chegada na abertura'],
  ['/minha/midias', 'Mídias', 'artes de resultado e premiados'],
  ['/mercado', 'Monitoramento', 'vitrine agora e previsão'],
  ['/minha/simulador', 'Simulador de posição', 'em que página você cai'],
];

export default async function Inicio() {
  const fonte = fonteDeDados();
  const [p, ctx, aberturas, ranking] = await Promise.all([painelInicio(fonte), contexto(), fonte.aberturas(), rankingPeriodo(fonte, { semanas: 1, criterio: 'mais_aberturas' })]);
  const recentes = [...aberturas].sort((a, b) => b.t0.getTime() - a.t0.getTime()).slice(0, 6);
  const h = p.hoje;
  const nome = ctx?.usuario.nome.split(' ')[0];

  return (
    <div className="space-y-6">
      {/* console: saudação, loja e a próxima abertura */}
      <section className="relative overflow-hidden rounded-xl border border-zinc-800 bg-[#0b1018] p-5 text-zinc-100 shadow-[0_20px_50px_-30px_rgb(0_0_0/0.6)] sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border border-[#b8ef3d]/15">
          <div className="absolute inset-10 rounded-full border border-[#b8ef3d]/15" />
          <div className="absolute inset-20 rounded-full border border-[#b8ef3d]/20" />
          <div className="absolute inset-0 animate-varredura rounded-full" style={{ background: 'conic-gradient(from 0deg, rgb(184 239 61 / 0.16), transparent 60deg)' }} />
        </div>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-zinc-500">{fmtDataLonga(p.agora)}</p>
            <h1 className="mt-1 text-2xl sm:text-3xl">
              {saudacao(p.agora)}
              {nome ? `, ${nome}` : ''}.
            </h1>
            {p.loja ? (
              <p className="mt-1 text-sm text-zinc-400">
                <Link className="text-zinc-200 underline-offset-2 hover:underline" href={`/lotericas/${p.loja.codigoCaixa}`}>
                  {p.loja.nome}
                </Link>
                {p.loja.cidade ? ` · ${p.loja.cidade}/${p.loja.uf}` : ''}
                {h?.origem === 'vitrine' ? <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">estimativa pela vitrine</span> : null}
              </p>
            ) : (
              <p className="mt-1 text-sm text-zinc-400">Cadastre a sua lotérica na conta para ver os seus números aqui.</p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">{p.abertura.emAndamento ? 'abertura em andamento desde' : 'próxima abertura'}</p>
            <p className="visor text-3xl font-semibold text-[#b8ef3d]">{fmtHora(p.abertura.t0).slice(0, 5)}</p>
            <div className="text-zinc-300 [&_span]:text-base">
              {p.abertura.emAndamento ? (
                <Link href="/ao-vivo" className="text-sm underline-offset-2 hover:underline">
                  acompanhar ao vivo
                </Link>
              ) : (
                <Contagem alvo={p.abertura.t0.toISOString()} rotulo="faltam" alertaEm={2 * 60_000} />
              )}
            </div>
          </div>
        </div>
        {p.especial ? (
          <Link href={p.especial.href} className="relative mt-5 flex items-center justify-between gap-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-100 hover:bg-amber-400/15">
            <span>
              <strong>{p.especial.nome}</strong> em {p.especial.dias === 0 ? 'hoje' : `${p.especial.dias} ${p.especial.dias === 1 ? 'dia' : 'dias'}`} (31/12): filas, prêmio e contagem regressiva
            </span>
            <span aria-hidden>→</span>
          </Link>
        ) : null}
      </section>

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
          <Kpi rotulo="Resultado hoje" valor={<span className={h.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}>{fmtMoeda(h.lucro)}</span>} detalhe="tarifa − sobra + comissão (parcial)" />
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
        <section className="cartao lg:col-span-3">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Seus bolões por loteria (hoje)</h2>
            <Link href="/minha/boloes" className="link text-sm">
              Bolões MKP
            </Link>
          </div>
          {h?.porModalidade.length ? (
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
                    <td>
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
          ) : (
            <p className="text-sm text-zinc-500">{p.loja ? 'Nenhum bolão da sua lotérica inserido hoje.' : 'Sem lotérica cadastrada.'}</p>
          )}
        </section>

        <section className="cartao lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Mercado agora</h2>
            <Link href="/mercado" className="link text-sm">
              Monitoramento
            </Link>
          </div>
          {p.mercado.length ? (
            <ul className="space-y-2.5">
              {p.mercado.slice(0, 6).map((c) => (
                <li key={c.concurso.chave}>
                  <Link href={`/mercado?concurso=${encodeURIComponent(c.concurso.chave)}`} className="group block rounded-md border border-zinc-200 px-3 py-2 transition-colors hover:border-sky-600/40 dark:border-zinc-800 dark:hover:border-[#b8ef3d]/30">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">
                        {NOME_MODALIDADE[c.concurso.modalidade]} <span className="tabular text-xs text-zinc-500">{c.concurso.concurso}</span>
                      </span>
                      <span className="visor text-sm">{fmtMoeda(c.retrato.valor)}</span>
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <section className="cartao">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Sorteios de hoje</h2>
            <Link href="/calendario" className="link text-sm">
              Calendário
            </Link>
          </div>
          {p.sorteios.sorteios.length ? (
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {p.sorteios.sorteios.map((s) => (
                <li key={s.modalidade} className="flex items-baseline justify-between gap-2 py-1.5">
                  <span>
                    {NOME_MODALIDADE[s.modalidade]}
                    {s.especial ? <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-semibold uppercase text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">{s.especial}</span> : null}
                  </span>
                  <span className="tabular text-xs text-zinc-500">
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
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="font-semibold">Seu site</h2>
              <Link href="/minha/site" className="link text-sm">
                {p.site.feitos === p.site.itens.length ? 'Ver' : 'Completar'}
              </Link>
            </div>
            <p className="mb-2 text-xs text-zinc-500">
              {p.site.feitos} de {p.site.itens.length} itens preenchidos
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
                <li key={t} className="flex items-center gap-2">
                  <span aria-hidden className={`inline-flex size-4 items-center justify-center rounded-full text-[10px] font-bold ${ok ? 'bg-sky-600 text-white dark:bg-[#b8ef3d] dark:text-zinc-950' : 'border border-zinc-300 dark:border-zinc-600'}`}>
                    {ok ? '✓' : ''}
                  </span>
                  <span className={ok ? '' : 'text-zinc-500'}>{t}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="cartao">
          <h2 className="mb-3 font-semibold">Atalhos</h2>
          <ul className="grid grid-cols-2 gap-2">
            {ATALHOS.map(([href, t, d]) => (
              <li key={href}>
                <Link href={href} className="block h-full rounded-md border border-zinc-200 px-2.5 py-2 transition-colors hover:border-sky-600/40 hover:bg-sky-50/50 dark:border-zinc-800 dark:hover:border-[#b8ef3d]/30 dark:hover:bg-white/[0.02]">
                  <span className="block text-sm font-medium">{t}</span>
                  <span className="block text-[11px] leading-snug text-zinc-500">{d}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Raio-X de Abertura (some no modo resumo) */}
      <section className="so-analista cartao space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Raio-X de Abertura</h2>
            <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Para qualquer lotérica: quantas aberturas pegou na semana, a que horas entrou o 1º bolão e em que colocação ficou na cidade, no estado e no Brasil.
            </p>
          </div>
          <BuscaLoterica />
        </div>
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="rotulo">Quem mais abriu nesta semana (Brasil)</h3>
              <Link href="/ranking" className="link text-sm">
                ranking completo
              </Link>
            </div>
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
                  <tr key={l.loterica.codigoCaixa} className={p.loja?.codigoCaixa === l.loterica.codigoCaixa ? 'bg-sky-50 dark:bg-[#b8ef3d]/[0.06]' : ''}>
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
          <div className="lg:col-span-2">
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
