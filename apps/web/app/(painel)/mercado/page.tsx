import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { Abas } from '@/components/Abas';
import { AtualizarSozinho } from '@/components/AtualizarSozinho';
import { GraficoComLinhas } from '@/components/GraficoComLinhas';
import { minhaLoterica } from '@/lib/minha';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Grafico } from '@/components/Grafico';
import { Kpi } from '@/components/Kpi';
import { PrevisaoFechamento } from '@/components/PrevisaoFechamento';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataLonga, fmtHora, fmtInt, fmtMoeda, fmtMoedaCurta, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { abasDoConcurso, lerAba, lerFiltro, lerInstante, monitoramento, previsaoDoConcurso } from '@/lib/mercado';
import { Ampliavel } from '@/components/Ampliavel';
import { MarcaLoteria } from '@/components/MarcaLoteria';
import { BOLAO_GRANDE, MODALIDADES, type ModalidadeSlug } from '@radar/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Monitoramento MKP' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const hm = (d: Date) => fmtHora(d).slice(0, 5);
const ESTILOS: [Estilo, string][] = [
  ['claro', 'Claro'],
  ['colorido', 'Colorido'],
  ['lista', 'Lista'],
];
type Estilo = 'claro' | 'colorido' | 'lista';
const lerEstilo = (v: string | undefined): Estilo => (v === 'colorido' || v === 'lista' ? v : 'claro');
const fmtMil = (v: number) => (v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : fmtMoeda(v));
const ABAS: [string, string][] = [
  ['minuto', 'Minuto a minuto'],
  ['hora', 'Hora a hora'],
  ['paginas', 'Páginas'],
  ['valor', 'R$ minuto a minuto'],
];

function paraCampo(d: Date): string {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return p.replace(' ', 'T');
}

export default async function Monitoramento({ searchParams }: Props) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const filtro = lerFiltro({ uf: sp.uf ?? null });
  const em = lerInstante(sp.em);
  const [m, loja] = await Promise.all([monitoramento(fonte, { em, filtro }), minhaLoterica(fonte, null).catch(() => null)]);
  const minhaUf = loja?.uf || null;
  const sel = m.cartoes.find((c) => c.concurso.chave === sp.concurso) ?? m.cartoes[0];
  const aba = lerAba(sp.aba);
  const det = sel ? await abasDoConcurso(fonte, sel.concurso.chave, { em: m.em, aba, filtro }) : null;
  const prev = sel && !sel.encerrado ? await previsaoDoConcurso(fonte, sel.concurso.chave, { em: m.em }) : null;
  const estilo = lerEstilo(sp.estilo);
  const params: Record<string, string> = { ...(sp.uf ? { uf: sp.uf } : {}), ...(sp.em ? { em: sp.em } : {}), ...(sel ? { concurso: sel.concurso.chave } : {}), ...(estilo !== 'claro' ? { estilo } : {}) };
  const q = new URLSearchParams(params);

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        titulo="Monitoramento MKP"
        acoes={
          <>
            <div className="flex flex-wrap items-center gap-3">
              {minhaUf ? (
                sp.uf === minhaUf ? (
                  <Link className="botao" href={`/mercado?${new URLSearchParams({ ...(sp.em ? { em: sp.em } : {}), ...(sel ? { concurso: sel.concurso.chave } : {}) })}`}>
                    Ver o Brasil
                  </Link>
                ) : (
                  <Link className="botao" href={`/mercado?${new URLSearchParams({ uf: minhaUf, ...(sp.em ? { em: sp.em } : {}), ...(sel ? { concurso: sel.concurso.chave } : {}) })}`}>
                    Ver só {minhaUf}
                  </Link>
                )
              ) : null}
              {m.retrato ? <Link className="botao" href={`/mercado${sp.uf ? `?uf=${sp.uf}` : ''}`}>Voltar ao vivo</Link> : <AtualizarSozinho segundos={60} />}
            </div>
          </>
        }
      >
        {m.retrato ? `Retrato de ${fmtDataLonga(m.em)} às ${hm(m.em)}` : `Ao vivo · ${fmtDataLonga(m.em)} ${fmtHora(m.em)}`} · {sp.uf || 'Brasil'}
      </CabecalhoPagina>

      <section className="cartao">
        <FormFiltros>
          <Seletor nome="uf" rotulo="UF" valor={sp.uf ?? ''} opcoes={[['', 'Brasil'], ...m.ufs.map((u) => [u, u] as [string, string])]} />
          <label className="flex flex-col gap-1">
            <span className="rotulo">Retrato (data e hora)</span>
            <input type="datetime-local" name="em" defaultValue={sp.em ?? paraCampo(m.em)} className="campo" />
          </label>
          {sel ? <input type="hidden" name="concurso" value={sel.concurso.chave} /> : null}
        </FormFiltros>
      </section>

      {m.cartoes.length === 0 ? <p className="cartao text-sm text-zinc-500">Nenhum concurso à venda neste instante.</p> : null}
      {m.cartoes.length ? (
        <div className="flex flex-wrap items-center gap-2 text-[13px]" role="group" aria-label="Estilo dos cartões">
          <span className="text-zinc-500">Ver como:</span>
          {ESTILOS.map(([v, t]) => {
            const { estilo: _e, ...resto } = params;
            return (
              <Link key={v} href={`/mercado?${new URLSearchParams({ ...resto, ...(v !== 'claro' ? { estilo: v } : {}) })}`} className={`rounded-md px-2.5 py-1 ${estilo === v ? 'bg-sky-600 text-white' : 'border border-zinc-300 dark:border-zinc-700'}`} aria-current={estilo === v ? 'true' : undefined}>
                {t}
              </Link>
            );
          })}
        </div>
      ) : null}
      {estilo === 'lista' && m.cartoes.length ? (
        <section className="cartao overflow-x-auto">
          <table className="tabela tabular min-w-[900px]">
            <thead>
              <tr>
                <th>Concurso</th>
                <th className="text-right">Bolões</th>
                <th className="text-right">Cotas</th>
                <th className="text-right">Lotéricas</th>
                <th className="text-right">À venda</th>
                <th className="text-right">Ritmo</th>
                <th className="text-right">Esgotados</th>
                <th>Maiores bolões</th>
                <th className="text-right">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {m.cartoes.map(({ concurso: c, retrato: r, encerrado }) => (
                <tr key={c.chave} className={sel?.concurso.chave === c.chave ? 'bg-sky-50 dark:bg-sky-500/10' : ''}>
                  <td className="whitespace-nowrap">
                    <Link className="link inline-flex items-center gap-2" href={`/mercado?${new URLSearchParams({ ...params, concurso: c.chave })}`}>
                      <MarcaLoteria modalidade={c.modalidade} tamanho={22} />
                      {NOME_MODALIDADE[c.modalidade]} {c.concurso}
                    </Link>
                  </td>
                  <td className="text-right">{fmtInt(r.boloes)}</td>
                  <td className="text-right">{fmtInt(r.cotas)}</td>
                  <td className="text-right">{fmtInt(r.lotericas)}</td>
                  <td className="text-right">{fmtMoeda(r.valor)}</td>
                  <td className="text-right">{r.ritmoPorMinuto.toLocaleString('pt-BR')}/min</td>
                  <td className="text-right">{fmtPct(r.pctEsgotado, 1)}</td>
                  <td className="whitespace-nowrap text-[13px] text-zinc-600 dark:text-zinc-400">
                    {r.maiores.slice(0, 3).map((b) => fmtMil(b.valorTotal)).join(' · ') || '—'}
                    {r.acima10mil ? <span className="ml-1 text-zinc-500">({fmtInt(r.acima10mil)} ≥ R$ 10 mil)</span> : null}
                  </td>
                  <td className={`whitespace-nowrap text-right text-xs ${encerrado ? 'text-amber-700 dark:text-amber-400' : 'text-zinc-500'}`}>{c.fechaEm ? `${encerrado ? 'encerrado ' : ''}${fmtDataLonga(c.fechaEm)} ${hm(c.fechaEm)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {m.cartoes.map(({ concurso: c, retrato: r, encerrado, comparacao: cmp }) => {
          const cor = MODALIDADES[c.modalidade as ModalidadeSlug]?.cor ?? '#16586b';
          return (
          <Link
            key={c.chave}
            href={`/mercado?${new URLSearchParams({ ...params, concurso: c.chave })}`}
            style={estilo === 'colorido' ? { borderTopColor: cor, borderTopWidth: 4 } : undefined}
            className={`cartao block space-y-3 transition hover:border-zinc-300 dark:hover:border-zinc-700 ${sel?.concurso.chave === c.chave ? 'border-sky-600/50 ring-1 ring-sky-600/30 dark:border-sky-400/50' : ''}`}
          >
            <div className="flex items-baseline justify-between">
              <h2 className="flex items-center gap-2 font-semibold">
                {estilo === 'colorido' ? <MarcaLoteria modalidade={c.modalidade} tamanho={24} /> : null}
                {NOME_MODALIDADE[c.modalidade]} {c.concurso}
              </h2>
              <span className={`text-xs ${encerrado ? 'font-medium text-amber-700 dark:text-amber-400' : 'text-zinc-500'}`}>
                {c.fechaEm ? `${encerrado ? 'encerrado às' : 'fecha'} ${encerrado ? '' : `${fmtDataLonga(c.fechaEm)} `}${hm(c.fechaEm)}` : ''}
              </span>
            </div>
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2 text-sm tabular">
              <div><dt className="rotulo">Bolões</dt><dd className="text-lg font-semibold">{fmtInt(r.boloes)}</dd></div>
              <div><dt className="rotulo">Cotas</dt><dd className="text-lg font-semibold">{fmtInt(r.cotas)}</dd></div>
              <div><dt className="rotulo">Lotéricas</dt><dd className="text-lg font-semibold">{fmtInt(r.lotericas)}</dd></div>
              <div className="min-w-0"><dt className="rotulo">À venda</dt><dd className="truncate" title={fmtMoeda(r.valor)}>{fmtMoedaCurta(r.valor)}</dd></div>
              <div><dt className="rotulo">Páginas</dt><dd>{fmtInt(r.paginas)}</dd></div>
              <div><dt className="rotulo">Ticket médio</dt><dd>{r.ticketMedio === null ? '—' : fmtMoeda(r.ticketMedio)}</dd></div>
              <div><dt className="rotulo">Δ 5 min</dt><dd>{fmtInt(r.delta5min.cotasVendidas)} vendidas · {r.delta5min.novos} novos</dd></div>
              <div><dt className="rotulo">Ritmo</dt><dd>{r.ritmoPorMinuto.toLocaleString('pt-BR')} cotas/min</dd></div>
              <div><dt className="rotulo">Esgotados</dt><dd>{fmtPct(r.pctEsgotado, 1)}</dd></div>
            </dl>
            {r.maiores.length ? (
              <p className="border-t border-zinc-100 pt-2 text-[12.5px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                <span className="text-zinc-500">Maiores bolões:</span> <span className="tabular">{r.maiores.slice(0, 3).map((b) => fmtMil(b.valorTotal)).join(' · ')}</span>
                {r.acima10mil || c.especial ? <span className="ml-1">· {fmtInt(r.acima10mil)} com R$ {fmtInt(BOLAO_GRANDE / 1000)} mil ou mais</span> : null}
              </p>
            ) : null}
            {cmp && cmp.variacaoValor !== null ? (
              <p className="border-t border-zinc-100 pt-2 text-[12.5px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                <span className={cmp.variacaoValor >= 0 ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'font-medium text-rose-700 dark:text-rose-400'}>
                  {cmp.variacaoValor >= 0 ? '+' : '−'}
                  {fmtPct(Math.abs(cmp.variacaoValor))}
                </span>{' '}
                de R$ inserido que o {cmp.concursoAnterior.toLocaleString('pt-BR')} a esta altura · vendido {cmp.difPctVendido >= 0 ? '+' : '−'}
                {Math.abs(Math.round(cmp.difPctVendido * 100))} p.p.
              </p>
            ) : null}
          </Link>
          );
        })}
      </div>
      )}

      {sel && det ? (
        <section className="cartao space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {NOME_MODALIDADE[sel.concurso.modalidade]} {sel.concurso.concurso}
            </h2>
            <div className="flex gap-2 text-sm">
              <Link className="link" href={`/mercado/filas?${new URLSearchParams({ concurso: sel.concurso.chave, ...(sp.uf ? { uf: sp.uf } : {}) })}`}>Filas deste concurso</Link>
              <a className="botao" href={`/api/mercado/serie?${q}&aba=${aba}&formato=csv`}>CSV</a>
              <a className="botao" href={`/api/mercado/serie?${q}&aba=${aba}&formato=xlsx`}>Excel</a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi rotulo="Inseridos" valor={fmtInt(sel.retrato.inseridos)} detalhe={fmtMoeda(sel.retrato.valorInserido)} />
            <Kpi rotulo="Vendido" valor={fmtMoeda(sel.retrato.valorVendido)} detalhe={`${fmtInt(sel.retrato.cotasVendidas)} cotas`} />
            <Kpi rotulo="Filas" valor={fmtInt(sel.retrato.filas)} detalhe={`${fmtInt(sel.retrato.paginas)} páginas`} />
            <Kpi rotulo="Bolão médio à venda" valor={sel.retrato.valorMedioBolao === null ? '—' : fmtMoeda(sel.retrato.valorMedioBolao)} />
          </div>
          {prev ? <PrevisaoFechamento d={prev} em={m.em} /> : null}
          {det.porHora.length > 1 ? (
            <Ampliavel titulo={`Histórico de ${NOME_MODALIDADE[sel.concurso.modalidade]} ${sel.concurso.concurso}, hora a hora`}>
            <GraficoComLinhas
              titulo="Histórico do concurso, hora a hora (cotas)"
              rotulos={det.porHora.map((p) => hm(p.t))}
              desligadas={['mínimo para zerar (por hora)']}
              series={[
                { nome: 'à venda', valores: det.porHora.map((p) => p.cotas), cor: 'text-sky-600' },
                { nome: 'vendidas na hora', valores: det.porHora.map((p) => p.cotasVendidas), cor: 'text-emerald-500' },
                ...(prev && 'previsao' in prev && prev.previsao
                  ? [
                      { nome: 'sobra prevista no fechamento', valores: det.porHora.map(() => Math.round(prev.previsao!.cotasSobra.previsto)), cor: 'text-amber-500' },
                      ...(prev.previsao.minimoParaZerar ? [{ nome: 'mínimo para zerar (por hora)', valores: det.porHora.map(() => Math.round(prev.previsao!.minimoParaZerar!.cotasPorHora)), cor: 'text-rose-500' }] : []),
                    ]
                  : []),
              ]}
            />
            </Ampliavel>
          ) : null}
          <Abas abas={ABAS} ativa={aba} base="/mercado" params={params} />
          {aba === 'minuto' ? (
            <>
              <Grafico titulo="Cotas vendidas por minuto (última hora)" tipo="barras" rotulos={det.porMinuto.map((p) => hm(p.t))} series={[{ nome: 'cotas vendidas', valores: det.porMinuto.map((p) => p.cotasVendidas), cor: 'text-sky-500' }]} />
              <div className="so-analista"><TabelaSerie pontos={[...det.porMinuto].reverse().slice(0, 30)} rotulo={(t) => hm(t)} /></div>
            </>
          ) : aba === 'hora' ? (
            <>
              <Grafico titulo="Bolões à venda e novos por hora" tipo="barras" rotulos={det.porHora.map((p) => hm(new Date(p.t.getTime() - 3_600_000)))} series={[{ nome: 'novos', valores: det.porHora.map((p) => p.novos), cor: 'text-emerald-500' }, { nome: 'esgotados', valores: det.porHora.map((p) => p.esgotados), cor: 'text-rose-500' }]} />
              <div className="so-analista"><TabelaSerie pontos={[...det.porHora].reverse()} rotulo={(t) => `${fmtDataLonga(new Date(t.getTime() - 3_600_000)).slice(0, 11)} ${hm(new Date(t.getTime() - 3_600_000))}`} /></div>
            </>
          ) : aba === 'paginas' ? (
            <>
              <Grafico titulo="Páginas da vitrine (hora a hora)" rotulos={det.porHora.map((p) => hm(p.t))} series={[{ nome: 'páginas', valores: det.porHora.map((p) => p.paginas), cor: 'text-violet-500' }]} />
              <div className="overflow-x-auto">
                <table className="so-analista tabela tabular min-w-[640px]">
                  <thead><tr><th>Fila</th><th className="text-right">À venda</th><th>Páginas</th><th className="text-right">% vendido</th><th className="text-right">Cota média</th><th>Formato mais colocado</th></tr></thead>
                  <tbody>
                    {det.filas.porFila.slice(0, 15).map((f) => (
                      <tr key={f.fila}><td>{f.fila}ª</td><td className="text-right">{fmtInt(f.aVenda)}</td><td>{f.paginaDe ? `${f.paginaDe} a ${f.paginaAte}` : '—'}</td><td className="text-right">{fmtPct(f.pctVendido)}</td><td className="text-right">{fmtMoeda(f.cotaMedia)}</td><td className="font-mono text-xs">{f.formatoMaisColocado}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <Grafico titulo="R$ à venda e R$ vendido por minuto (última hora)" rotulos={det.porMinuto.map((p) => hm(p.t))} series={[{ nome: 'R$ vendido no minuto', valores: det.porMinuto.map((p) => p.valorVendido), cor: 'text-emerald-500' }]} tipo="barras" />
              <Grafico rotulos={det.porMinuto.map((p) => hm(p.t))} series={[{ nome: 'R$ à venda', valores: det.porMinuto.map((p) => p.valor), cor: 'text-sky-500' }]} />
            </>
          )}
          <h3 className="so-analista pt-2 font-semibold">Maiores bolões à venda</h3>
          <div className="so-analista overflow-x-auto">
            <table className="tabela tabular min-w-[720px]">
              <thead><tr><th>Lotérica</th><th>Cidade</th><th>Formato</th><th className="text-right">Fila</th><th className="text-right">Bolão</th><th className="text-right">Cota</th><th className="text-right">Restam</th><th>Entrou</th></tr></thead>
              <tbody>
                {sel.retrato.maiores.map((b) => (
                  <tr key={b.id}>
                    <td><Link className="link" href={`/estatisticas/lotericas/${b.loterica.codigoCaixa}`}>{b.loterica.nome}</Link></td>
                    <td>{b.loterica.cidade}/{b.loterica.uf}</td>
                    <td className="font-mono text-xs">{b.formato}</td>
                    <td className="text-right">{b.fila}</td>
                    <td className="text-right">{fmtMoeda(b.valorTotal)}</td>
                    <td className="text-right">{fmtMoeda(b.valorCotaBase)}</td>
                    <td className="text-right">{b.disponiveis}/{b.cotasTotal}</td>
                    <td>{fmtDataLonga(b.entrouEm).slice(0, 11)} {hm(b.entrouEm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      <p className="text-xs text-zinc-500">
        Estimativas a partir de leituras periódicas da vitrine pública; vendas = quedas de cotas disponíveis entre leituras. Valores sem tarifa.
      </p>
    </div>
  );
}

function TabelaSerie({ pontos, rotulo }: { pontos: { t: Date; boloes: number; cotas: number; valor: number; paginas: number; novos: number; cotasVendidas: number; valorVendido: number; esgotados: number }[]; rotulo: (t: Date) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="tabela tabular min-w-[720px]">
        <thead>
          <tr><th>Até</th><th className="text-right">Bolões</th><th className="text-right">Cotas</th><th className="text-right">À venda</th><th className="text-right">Páginas</th><th className="text-right">Novos</th><th className="text-right">Cotas vendidas</th><th className="text-right">R$ vendido</th><th className="text-right">Esgotados</th></tr>
        </thead>
        <tbody>
          {pontos.map((p) => (
            <tr key={p.t.getTime()}>
              <td>{rotulo(p.t)}</td><td className="text-right">{fmtInt(p.boloes)}</td><td className="text-right">{fmtInt(p.cotas)}</td><td className="text-right">{fmtMoeda(p.valor)}</td><td className="text-right">{p.paginas}</td>
              <td className="text-right">{p.novos}</td><td className="text-right">{fmtInt(p.cotasVendidas)}</td><td className="text-right">{fmtMoeda(p.valorVendido)}</td><td className="text-right">{p.esgotados}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
