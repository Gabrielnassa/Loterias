import Link from 'next/link';
import type { ReactNode } from 'react';
import { diaSP, estadoConvite, MODALIDADES, NOME_PAPEL } from '@radar/core';
import { AvisoNotificacoes } from '@/components/AvisoNotificacoes';
import { BuscaLoterica } from '@/components/BuscaLoterica';
import { Contagem } from '@/components/Contagem';
import { BarraLoteria, MarcaLoteria } from '@/components/MarcaLoteria';
import { FundoCabecalho } from '@/components/moldura/FundoCabecalho';
import { IconeMenu } from '@/components/moldura/IconeMenu';
import { TituloCartao, type TomTitulo } from '@/components/TituloCartao';
import { textoSobreCor } from '@/lib/cor';
import { repositorioContas } from '@/lib/contas/ativo';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtAtraso, fmtDataCurta, fmtDataLonga, fmtHora, fmtInt, fmtMoeda, fmtMoedaCurta, fmtPct, fmtPremio, NOME_MODALIDADE } from '@/lib/formato';
import { painelInicio } from '@/lib/inicio';
import { menuPara, type IconeItem } from '@/lib/navegacao';
import { rankingPeriodo } from '@/lib/servico';

export const dynamic = 'force-dynamic';

const semana = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short' });
const quando = (d: Date) => `${semana.format(d).replace('.', '')} ${fmtDataCurta(d)}, ${fmtHora(d).slice(0, 2).replace(/^0/, '')}h`;

/** Saudação pela hora de São Paulo. */
function saudacao(agora: Date): string {
  const h = Number(fmtHora(agora).slice(0, 2));
  return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
}

/** Número com sinal: + no positivo, − no negativo. */
const comSinal = (v: number, f: (n: number) => string) => (v > 0 ? `+ ${f(v)}` : v < 0 ? f(v).replace('−', '− ') : f(0));

/** Indicador dentro da faixa escura. */
function KpiFaixa({ rotulo, valor, detalhe, tom, children }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; tom?: 'positivo' | 'negativo'; children?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3 sm:px-4">
      <p className="text-[12.5px] text-zinc-400">{rotulo}</p>
      <p className={`visor mt-1 truncate text-[18px] font-semibold leading-tight sm:text-[22px] ${tom === 'positivo' ? 'text-emerald-300' : tom === 'negativo' ? 'text-rose-300' : 'text-white'}`}>{valor}</p>
      {detalhe ? <p className="mt-0.5 truncate text-[12px] text-zinc-400">{detalhe}</p> : null}
      {children}
    </div>
  );
}

const ACOES: [string, string, IconeItem][] = [
  ['/minha/boloes', 'Bolões MKP', 'bilhete'],
  ['/minha/site', 'Meu site', 'site'],
  ['/mercado', 'Monitoramento', 'atividade'],
  ['/calendario', 'Calendário', 'calendario'],
];

const ATALHOS: [string, string, IconeItem, TomTitulo][] = [
  ['/minha/boloes', 'Bolões MKP', 'bilhete', 'verde'],
  ['/minha/financeiro', 'Financeiro', 'carteira', 'ocre'],
  ['/minha/conferencia', 'Conferência', 'conferir', 'violeta'],
  ['/mercado', 'Monitoramento', 'atividade', 'azul'],
  ['/mercado/vai-zerar', 'Vai zerar?', 'medidor', 'rosa'],
  ['/estatisticas', 'Estatísticas', 'pizza', 'petroleo'],
  ['/calendario', 'Calendário', 'calendario', 'violeta'],
  ['/simulador', 'Simulador', 'calculadora', 'azul'],
  ['/minha/midias', 'Mídias', 'imagem', 'rosa'],
  ['/minha/cronometro', 'Cronômetro', 'cronometro', 'ocre'],
  ['/minha/sugestoes', 'Sugestões', 'lampada', 'verde'],
  ['/minha/site', 'Meu site', 'site', 'petroleo'],
];

const TOM_ATALHO: Record<TomTitulo, string> = {
  petroleo: 'bg-sky-600',
  verde: 'bg-emerald-600',
  violeta: 'bg-violet-600',
  ocre: 'bg-amber-500',
  rosa: 'bg-rose-500',
  azul: 'bg-blue-600',
};

export default async function Inicio({ searchParams }: { searchParams?: Promise<Record<string, string | undefined>> }) {
  const sp = (await searchParams) ?? {};
  const fonte = fonteDeDados();
  const [p, ctx, aberturas, ranking] = await Promise.all([painelInicio(fonte, sp.loja ?? null), contexto(), fonte.aberturas(), rankingPeriodo(fonte, { semanas: 1, criterio: 'mais_aberturas' })]);
  const recentes = [...aberturas].sort((a, b) => b.t0.getTime() - a.t0.getTime()).slice(0, 6);
  const h = p.hoje;
  const diaHoje = diaSP(p.agora);
  const nome = ctx?.usuario.nome?.trim().split(/\s+/)[0] ?? '';
  const liberadas = new Set(menuPara(ctx).flatMap((g) => g.itens.filter((i) => !i.bloqueada).map((i) => i.href)));
  const pode = (href: string) => !ctx || liberadas.has(href);
  const faltaSite = p.site ? p.site.itens.filter(([, ok]) => !ok).map(([t]) => t) : [];
  const mercadoVendidas = p.mercado.reduce((s, c) => s + c.retrato.cotasVendidas, 0);
  const mercadoCotas = mercadoVendidas + p.mercado.reduce((s, c) => s + c.retrato.cotas, 0);
  const lojasNoHoje = h ? new Set(h.porModalidade.filter((l) => l.aVenda > 0).map((l) => l.modalidade)).size : 0;
  // sua equipe (quem pode abrir Equipe): pessoas da conta e convites ainda abertos
  const contaId = ctx?.conta?.id ?? null;
  const repo = contaId && pode('/equipe') ? repositorioContas() : null;
  const equipe = repo && contaId ? await Promise.all([repo.membros(contaId), repo.convites(contaId)]).catch(() => null) : null;
  const pendentes = equipe ? equipe[1].filter((c) => estadoConvite(c, p.agora) === 'pendente') : [];
  const convitesAbertos = pendentes.length;
  const aguardando = ctx?.lojasAguardando ?? [];
  // mídias prontas: na demonstração as artes foram geradas no build; no sistema, sob demanda com a marca da loja
  const demo = process.env.NEXT_PUBLIC_DEMO === '1';
  const arte = (tipo: string, extra = '') => (demo ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/artes/${tipo}.png` : `/api/artes/${tipo}?loja=${p.loja?.codigoCaixa ?? ''}${extra}&tamanho=360`);
  const modResultado = p.premios[0]?.modalidade ?? 'mega-sena';
  const midias: [string, string][] = p.loja && pode('/minha/midias')
    ? [
        [arte('resultado', `&modalidade=${modResultado}&data=${diaHoje}`), `Resultado · ${NOME_MODALIDADE[modResultado]}`],
        [arte('boloes'), 'Bolões à venda'],
        [arte('amanha'), 'Corre amanhã'],
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* faixa do alto: saudação, a loja, atalhos e os números dos bolões em aberto */}
      <FundoCabecalho eco={false} className="px-5 py-6 sm:px-8 sm:py-8">
        <div className="grid items-center gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
          <div className="min-w-0">
            <p className="text-[13px] capitalize text-zinc-400">{fmtDataLonga(p.agora)}</p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight text-white sm:text-[34px]">
              {saudacao(p.agora)}
              {nome ? `, ${nome}` : ''}!
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-zinc-300">
              {p.loja ? (
                <>
                  <strong className="font-semibold text-white">{p.loja.nome}</strong>
                  {ctx?.plano ? <span className="rounded-md border border-sky-400/40 bg-sky-400/15 px-1.5 py-px text-[11.5px] font-medium text-sky-300">{ctx.plano.nome}</span> : null}
                  {p.loja.cidade ? <span className="text-zinc-400">{`${p.loja.cidade}/${p.loja.uf}`}</span> : null}
                  {h?.origem === 'vitrine' ? <span className="text-zinc-400">· estimativa pela vitrine</span> : null}
                </>
              ) : (
                <span>Cadastre a sua lotérica na conta para ver os seus números aqui.</span>
              )}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {ACOES.filter(([href]) => pode(href)).map(([href, t, ic], i) => (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-[14px] font-medium transition-colors ${i === 0 ? 'bg-white text-[#0e2029] hover:bg-sky-50' : 'border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.1]'}`}
                >
                  <IconeMenu nome={ic} className="size-4" />
                  {t}
                </Link>
              ))}
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-2 text-[13px] text-zinc-300">
              <span aria-hidden className="size-2 rounded-full bg-[var(--color-ocre)]" />
              {p.abertura.emAndamento ? (
                <>
                  Abertura em andamento desde <strong className="visor font-semibold text-white">{fmtHora(p.abertura.t0).slice(0, 5)}</strong> ·{' '}
                  <Link className="font-medium text-sky-300 hover:underline" href="/ao-vivo">
                    acompanhar ao vivo
                  </Link>
                </>
              ) : (
                <>
                  Próxima abertura às <strong className="visor font-semibold text-white">{fmtHora(p.abertura.t0).slice(0, 5)}</strong> · faltam{' '}
                  <span className="[&_.visor]:text-[13px] [&_.visor]:font-semibold [&_.visor]:text-white">
                    <Contagem alvo={p.abertura.t0.toISOString()} alertaEm={2 * 60_000} agora={p.agora.toISOString()} />
                  </span>
                </>
              )}
            </p>
          </div>

          {h ? (
            <div className="grid grid-cols-2 gap-3">
              <KpiFaixa rotulo="Bolões à venda" valor={fmtInt(h.aVenda)} detalhe={`${lojasNoHoje} ${lojasNoHoje === 1 ? 'loteria' : 'loterias'} · ${fmtInt(h.inseridosHoje)} inseridos hoje`} />
              <KpiFaixa
                rotulo="Cotas vendidas"
                valor={fmtInt(h.cotasVendidas)}
                detalhe={`de ${fmtInt(h.cotasTotal)} (${h.cotasTotal ? fmtPct(h.cotasVendidas / h.cotasTotal) : '—'})`}
              />
              <KpiFaixa rotulo="Recebido em bolões" valor={<span title={fmtMoeda(h.recebido)}>{fmtMoedaCurta(h.recebido)}</span>} detalhe={h.origem === 'banco' ? 'internet + balcão · em aberto' : 'só internet (vitrine)'} />
              <KpiFaixa rotulo="Resultado até agora" valor={<span title={fmtMoeda(h.lucro)}>{comSinal(h.lucro, fmtMoedaCurta)}</span>} tom={h.lucro > 0 ? 'positivo' : h.lucro < 0 ? 'negativo' : undefined} detalhe="tarifa − sobra + comissão" />
              <div className="col-span-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12.5px] text-zinc-400">
                  <span>Franquia de hoje</span>
                  <span>
                    <strong className="visor font-semibold text-white">{fmtMoeda(h.franquia.usado)}</strong> de {fmtMoeda(h.franquia.limite)} · resta {fmtMoeda(h.franquia.disponivel)}
                  </span>
                </div>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10">
                  <span
                    className={`block h-full rounded-full ${h.franquia.limite > 0 && h.franquia.usado / h.franquia.limite > 0.9 ? 'bg-amber-400' : 'bg-sky-400'}`}
                    style={{ width: `${(Math.min(1, h.franquia.limite ? h.franquia.usado / h.franquia.limite : 0) * 100).toFixed(1)}%` }}
                  />
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </FundoCabecalho>

      {ctx ? <AvisoNotificacoes /> : null}

      {/* pendências: o que vale fazer agora */}
      {(faltaSite.length && p.site) || h?.quaseEsgotados ? (
        <div className="grid gap-4 md:grid-cols-2">
          {faltaSite.length && p.site ? (
            <Link href="/minha/site" className="cartao group flex items-center gap-3.5 py-4 transition-colors hover:border-sky-300">
              <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                <IconeMenu nome="site" className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">Complete o site da sua lotérica</span>
                <span className="block truncate text-[13px] text-zinc-500">Falta: {faltaSite.join(', ')}</span>
              </span>
              <span aria-hidden className="text-zinc-400 transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          ) : null}
          {h?.quaseEsgotados ? (
            <Link href="/minha/midias" className="cartao group flex items-center gap-3.5 py-4 transition-colors hover:border-sky-300">
              <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <IconeMenu nome="bilhete" className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">
                  {h.quaseEsgotados} {h.quaseEsgotados === 1 ? 'bolão quase esgotado' : 'bolões quase esgotados'}
                </span>
                <span className="block truncate text-[13px] text-zinc-500">80% ou mais vendido: bom momento para postar o story do bolão</span>
              </span>
              <span aria-hidden className="text-zinc-400 transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="cartao min-w-0 lg:col-span-3">
          <TituloCartao icone="bilhete" tom="verde" titulo="Seus bolões agora" subtitulo="Nos concursos ainda à venda na vitrine da CAIXA, por loteria" acao={{ href: '/minha/boloes', texto: 'Abrir' }} />
          {h?.porModalidade.length ? (
            <ul className="-mx-5 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {h.porModalidade.map((l) => (
                <li key={`${l.modalidade}${l.concurso}`} className="flex items-center gap-3.5 px-5 py-3">
                  <MarcaLoteria modalidade={l.modalidade} tamanho={34} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[15px] font-semibold">
                        {NOME_MODALIDADE[l.modalidade]} <span className="tabular text-xs font-normal text-zinc-500">{l.concurso}</span>
                      </p>
                      <p className="visor shrink-0 text-[15px] font-semibold">{fmtMoeda(l.recebido)}</p>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 text-[12.5px] text-zinc-500">
                      <span className="truncate">
                        {l.boloes} {l.boloes === 1 ? 'bolão' : 'bolões'} · {fmtInt(l.cotasVendidas)}/{fmtInt(l.cotasTotal)} cotas{l.sorteioEm ? ` · sorteio ${quando(l.sorteioEm)}` : ''}
                      </span>
                      <span className={`tabular shrink-0 ${l.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : l.lucro > 0 ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{comSinal(l.lucro, fmtMoeda)}</span>
                    </div>
                    <BarraLoteria className="mt-2" modalidade={l.modalidade} fracao={l.cotasTotal ? l.cotasVendidas / l.cotasTotal : 0} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">{p.loja ? 'Nenhum bolão da sua lotérica à venda agora.' : 'Sem lotérica cadastrada.'}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ['/minha/financeiro', 'Financeiro', 'carteira'],
                ['/minha/conferencia', 'Conferência', 'trofeu'],
                ['/minha/midias', 'Imagens para postar', 'imagem'],
              ] as [string, string, IconeItem][]
            )
              .filter(([href]) => pode(href))
              .map(([href, t, ic]) => (
                <Link key={href} href={href} className="botao h-9 gap-1.5 text-[13px]">
                  <IconeMenu nome={ic} className="size-4" />
                  {t}
                </Link>
              ))}
          </div>
        </section>

        <section className="cartao min-w-0 lg:col-span-2">
          <TituloCartao
            icone="atividade"
            tom="azul"
            titulo="Mercado agora"
            subtitulo={p.mercado.length ? `${fmtInt(p.mercado.reduce((s, c) => s + c.retrato.boloes, 0))} bolões à venda no Brasil · ${mercadoCotas ? fmtPct(mercadoVendidas / mercadoCotas) : '—'} das cotas vendidas` : 'Concursos à venda na vitrine neste momento'}
            acao={{ href: '/mercado', texto: 'Monitoramento' }}
          />
          {p.mercado.length ? (
            <ul className="-mx-5 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
              {p.mercado.slice(0, 6).map((c) => {
                const vend = c.retrato.cotasVendidas;
                const tot = vend + c.retrato.cotas;
                return (
                  <li key={c.concurso.chave}>
                    <Link href={`/mercado?concurso=${encodeURIComponent(c.concurso.chave)}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <MarcaLoteria modalidade={c.concurso.modalidade} tamanho={30} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-semibold">
                            {NOME_MODALIDADE[c.concurso.modalidade]} <span className="tabular text-xs font-normal text-zinc-500">{c.concurso.concurso}</span>
                          </span>
                          <span className="visor shrink-0 text-sm font-semibold" title={fmtMoeda(c.retrato.valor)}>
                            {fmtMoedaCurta(c.retrato.valor)}
                          </span>
                        </span>
                        <span className="flex justify-between gap-2 text-xs text-zinc-500">
                          <span className="truncate">
                            {fmtInt(c.retrato.boloes)} bolões em {fmtInt(c.retrato.lotericas)} lotéricas · {tot ? fmtPct(vend / tot) : '—'} vendido
                          </span>
                          <span className="shrink-0">{fmtInt(c.retrato.inseridos)} inseridos</span>
                        </span>
                        <BarraLoteria className="mt-1.5" modalidade={c.concurso.modalidade} fracao={tot ? vend / tot : 0} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum concurso à venda agora.</p>
          )}
        </section>
      </div>

      <section className="cartao min-w-0">
          <TituloCartao icone="calendario" tom="ocre" titulo="Sorteiam hoje" subtitulo={`${p.sorteiosNumerados.length} ${p.sorteiosNumerados.length === 1 ? 'sorteio' : 'sorteios'} · bolões do concurso seguinte abrem 45 min depois`} acao={{ href: '/calendario', texto: 'Calendário' }} />
          {p.sorteiosNumerados.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {p.sorteiosNumerados.map((s) => {
                const cor = MODALIDADES[s.modalidade].cor;
                const pr = p.premios.find((x) => x.modalidade === s.modalidade && x.dia === diaHoje);
                const passou = s.sorteioEm.getTime() <= p.agora.getTime();
                return (
                  <div key={s.modalidade} className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-700/70">
                    <div className="flex items-center gap-2.5 px-3.5 pt-3">
                      <MarcaLoteria modalidade={s.modalidade} tamanho={28} />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{NOME_MODALIDADE[s.modalidade]}</span>
                      <span className={`selo ${passou ? '' : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'}`}>{passou ? 'sorteado' : 'aguardando'}</span>
                    </div>
                    <p className="flex justify-between gap-2 whitespace-nowrap px-3.5 pb-3 pt-2 text-[13px] text-zinc-600 dark:text-zinc-400">
                      <span>{s.numero ? `Conc. ${fmtInt(s.numero)}` : 'Concurso'}</span>
                      <span>sorteio às {fmtHora(s.sorteioEm).slice(0, 5)}</span>
                    </p>
                    {s.destaque ? <p className="-mt-1.5 px-3.5 pb-2.5 text-[12px] font-medium text-amber-700 dark:text-amber-300">{s.destaque}</p> : null}
                    <div className="flex items-baseline justify-between gap-2 px-3.5 py-2" style={{ background: cor, color: textoSobreCor(cor) }}>
                      {pr ? (
                        <>
                          <span className="text-[12px] opacity-90">Prêmio estimado</span>
                          <span className="text-[17px] font-semibold">{fmtPremio(pr.valor)}</span>
                        </>
                      ) : (
                        <span className="text-[12.5px]">próximo concurso abre às {fmtHora(s.aberturaEm).slice(0, 5)}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Sem sorteios hoje.</p>
          )}
          {p.sorteios.avisos.length ? <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">{p.sorteios.avisos.join(' · ')}</p> : null}
      </section>

        <div className="grid gap-6 md:grid-cols-2">
          {p.premios.length ? (
            <section className="cartao">
              <TituloCartao icone="trofeu" tom="violeta" titulo="Próximos prêmios" subtitulo="Estimativa da CAIXA no resultado anterior" acao={{ href: '/calendario', texto: 'Calendário' }} />
              <ul className="-mx-5 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
                {p.premios.slice(0, 7).map((x) => (
                  <li key={x.modalidade} className="flex items-center gap-3 px-5 py-2.5">
                    <MarcaLoteria modalidade={x.modalidade} tamanho={28} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                        {NOME_MODALIDADE[x.modalidade]}
                        {x.acumulou ? <span className="selo border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">acumulou</span> : null}
                      </span>
                      <span className="block text-xs text-zinc-500">{x.dia === diaHoje ? 'sorteio hoje' : x.dia ? `sorteio ${x.dia.split('-').reverse().slice(0, 2).join('/')}` : 'data a confirmar'}</span>
                    </span>
                    <span className="visor shrink-0 text-[15px] font-semibold" title={fmtMoeda(x.valor)}>
                      {fmtPremio(x.valor)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {p.site ? (
            <section className="cartao">
              <TituloCartao icone="site" tom="azul" titulo="Site da sua lotérica" subtitulo="Visitas e cliques dos últimos 7 dias" acao={{ href: '/minha/site', texto: p.site.feitos === p.site.itens.length ? 'Editar' : 'Completar' }} />
              {p.metricasSite ? (
                <dl className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['visitas', p.metricasSite.visitas],
                      ['pessoas', p.metricasSite.pessoas],
                      ['cliques p/ comprar', p.metricasSite.whatsapp + p.metricasSite.caixa],
                    ] as const
                  ).map(([t, v]) => (
                    <div key={t} className="rounded-lg bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/50">
                      <dd className="visor text-xl font-semibold leading-tight">{fmtInt(v)}</dd>
                      <dt className="text-[12px] text-zinc-500">{t}</dt>
                    </div>
                  ))}
                </dl>
              ) : null}
              <p className="mt-3 text-xs text-zinc-500">
                {p.site.feitos} de {p.site.itens.length} itens preenchidos
              </p>
              <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700/70">
                <span className="block h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{ width: `${((p.site.feitos / Math.max(1, p.site.itens.length)) * 100).toFixed(0)}%` }} />
              </span>
              {p.site.site ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link className="botao h-9 text-[13px]" href={`/${p.site.site.slug}`}>
                    Abrir o site
                  </Link>
                  <Link className="botao h-9 text-[13px]" href="/minha/midias">
                    QR e adesivo
                  </Link>
                </div>
              ) : null}
            </section>
          ) : null}
      </div>

      {midias.length || equipe ? (
        <div className="grid gap-6 md:grid-cols-2">
          {midias.length ? (
            <section className="cartao">
              <TituloCartao icone="imagem" tom="rosa" titulo="Mídias prontas" subtitulo="Com a marca da sua lotérica, para postar hoje" acao={{ href: '/minha/midias', texto: 'Mídias' }} />
              <ul className="grid grid-cols-3 gap-3">
                {midias.map(([src, rotulo]) => (
                  <li key={rotulo} className="min-w-0">
                    <Link href="/minha/midias" className="block overflow-hidden rounded-lg border border-zinc-200 transition-opacity hover:opacity-90 dark:border-zinc-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={rotulo} width={360} height={360} loading="lazy" className="aspect-square h-auto w-full bg-zinc-100 object-cover dark:bg-zinc-800" />
                    </Link>
                    <span className="mt-1.5 block truncate text-[12.5px] text-zinc-600 dark:text-zinc-400">{rotulo}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {equipe ? (
            <section className="cartao">
              <TituloCartao
                icone="equipe"
                tom="verde"
                titulo="Sua equipe"
                subtitulo={`${equipe[0].length} ${equipe[0].length === 1 ? 'pessoa' : 'pessoas'} na conta${convitesAbertos ? ` · ${convitesAbertos} ${convitesAbertos === 1 ? 'convite aberto' : 'convites abertos'}` : ''}`}
                acao={{ href: '/equipe', texto: 'Equipe' }}
              />
              <ul className="-mx-5 divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
                {equipe[0].slice(0, 5).map((m) => (
                  <li key={m.usuarioId} className="flex items-center gap-3 px-5 py-2.5">
                    <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-600 text-[13px] font-semibold text-white">
                      {(m.usuario.nome?.trim()[0] ?? '?').toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {m.usuario.nome || 'Sem nome'}
                      {m.usuarioId === ctx?.usuario.id ? <span className="font-normal text-zinc-500"> (você)</span> : null}
                    </span>
                    <span className="shrink-0 text-[12.5px] text-zinc-500">{NOME_PAPEL[m.papel]}</span>
                  </li>
                ))}
              </ul>
              {pendentes.length || aguardando.length ? (
                <div className="mt-3 space-y-1.5 text-[13px]">
                  <p className="font-semibold text-zinc-700 dark:text-zinc-300">Aguardando</p>
                  {pendentes.slice(0, 3).map((c) => (
                    <p key={c.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">
                        Convite para <span className="font-medium">{c.email}</span> ({NOME_PAPEL[c.papel].toLowerCase()})
                      </span>
                      <span className="shrink-0 text-zinc-500">vence {c.expiraEm.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' })}</span>
                    </p>
                  ))}
                  {aguardando.map((l) => (
                    <p key={l.codigo} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">
                        Lotérica <span className="font-medium">{l.nome}</span>
                      </span>
                      <span className={`selo shrink-0 ${l.situacao === 'recusada' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}`}>
                        {l.situacao === 'recusada' ? 'recusada' : 'em análise'}
                      </span>
                    </p>
                  ))}
                </div>
              ) : null}
              <Link className="botao mt-4 h-9 text-[13px]" href="/equipe#convidar">
                Convidar alguém
              </Link>
            </section>
          ) : null}
        </div>
      ) : null}

      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Atalhos</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {ATALHOS.filter(([href]) => pode(href)).map(([href, t, ic, tom]) => (
            <Link key={href} href={href} className="cartao group flex items-center gap-3 p-3 transition-colors hover:border-sky-300">
              <span aria-hidden className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-white ${TOM_ATALHO[tom]}`}>
                <IconeMenu nome={ic} className="size-[18px]" />
              </span>
              <span className="truncate text-[14px] font-medium">{t}</span>
            </Link>
          ))}
        </div>
      </section>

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
