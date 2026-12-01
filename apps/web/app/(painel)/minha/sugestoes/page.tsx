import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { tarifaPorCota } from '@radar/core';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataLonga, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { MinhaIndisponivel } from '@/lib/minha';
import { sugestoesParaLoja } from '@/lib/sugestoes';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sugestões' };

const COR_RISCO = { baixo: 'text-emerald-700 dark:text-emerald-400', medio: 'text-amber-700 dark:text-amber-400', alto: 'text-rose-700 dark:text-rose-400' } as const;
const NOME_FAIXA = { barato: 'Cota barata', medio: 'Cota média', alto: 'Cota alta' } as const;

export default async function Sugestoes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  let d;
  try {
    d = await sugestoesParaLoja(fonteDeDados(), { loja: sp.loja ?? null, dia: sp.dia ?? null, limite: sp.limite ? Number(sp.limite) : null, valorMaximo: sp.max ? Number(sp.max) : null });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const f = d.franquia;
  const q = new URLSearchParams({ loja: d.loterica.codigoCaixa, dia: d.dia, limite: String(f.limite) });
  const amanha = new Date(Date.parse(`${d.hoje.dia}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const comProntos = d.otimizador.filter((o) => o.prontos.length);
  return (
    <div className="space-y-6">
      <section className="cartao space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{d.ehHoje ? 'Franquia de hoje: o que ainda cabe' : `Franquia de ${fmtDataLonga(`${d.dia}T15:00:00Z`)}`}</h2>
            <p className="text-sm text-zinc-500">
              {d.loterica.nome} · base: o que vendeu em {d.uf} nas últimas {Math.round(d.dias / 7)} semanas, no mesmo dia da semana
              {d.ehHoje ? ` · hoje você já usou ${fmtMoeda(d.hoje.usado)} de ${fmtMoeda(d.hoje.limite)}` : ''}
            </p>
            <nav aria-label="Dia das sugestões" className="mt-2 inline-flex h-9 items-center rounded-md bg-zinc-200/60 p-[3px] text-[13px] font-medium dark:bg-zinc-800/70">
              <a href={`?loja=${d.loterica.codigoCaixa}&dia=${d.hoje.dia}`} aria-current={d.ehHoje ? 'page' : undefined} className={`flex h-full items-center rounded-[5px] px-3 ${d.ehHoje ? 'bg-white text-zinc-900 shadow-painel dark:bg-zinc-700 dark:text-white' : 'text-zinc-500'}`}>
                Hoje · livre {fmtMoeda(d.hoje.livre)}
              </a>
              <a href={`?loja=${d.loterica.codigoCaixa}&dia=${amanha}`} aria-current={d.dia === amanha ? 'page' : undefined} className={`flex h-full items-center rounded-[5px] px-3 ${d.dia === amanha ? 'bg-white text-zinc-900 shadow-painel dark:bg-zinc-700 dark:text-white' : 'text-zinc-500'}`}>
                Amanhã
              </a>
            </nav>
          </div>
          <div className="flex gap-2">
            <a className="botao" href={`/api/minha/sugestoes?${q}&formato=csv`}>CSV</a>
            <a className="botao" href={`/api/minha/sugestoes?${q}&formato=xlsx`}>Excel</a>
          </div>
        </div>
        <FormFiltros>
          <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
          <label className="flex flex-col gap-1"><span className="rotulo">Dia</span><input type="date" name="dia" defaultValue={d.dia} className="campo" /></label>
          <label className="flex flex-col gap-1"><span className="rotulo">Franquia (R$)</span><input type="number" name="limite" min={0} step={100} defaultValue={f.limite} className="campo w-32" /></label>
          <Seletor nome="max" rotulo="Bolão até" valor={sp.max ?? ''} opcoes={[['', 'qualquer valor'], ['200', 'R$ 200'], ['500', 'R$ 500'], ['1000', 'R$ 1.000'], ['2000', 'R$ 2.000']]} />
        </FormFiltros>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi rotulo="Franquia" valor={fmtMoeda(f.limite)} />
          <Kpi rotulo="Sugerido" valor={fmtMoeda(f.usado)} detalhe={fmtPct(f.limite ? f.usado / f.limite : 0)} />
          <Kpi rotulo="Fica livre" valor={fmtMoeda(f.sobraDaFranquia)} detalhe="o mercado não absorve mais com lucro" />
          <Kpi rotulo="Lucro esperado" valor={fmtMoeda(f.lucroEsperado)} detalhe="tarifa + comissão − sobra" />
        </div>
        <div className="overflow-x-auto">
          <table className="tabela tabular min-w-[900px]">
            <thead><tr><th>Loteria</th><th className="text-right">Sugerido</th><th>Formato</th><th className="text-right">Bolões</th><th className="text-right">Cota</th><th className="text-right">Lucro esp.</th><th>Risco</th><th>Por quê</th></tr></thead>
            <tbody>
              {f.linhas.map((l) => (
                <tr key={l.modalidade}>
                  <td className="whitespace-nowrap">{NOME_MODALIDADE[l.modalidade]}</td>
                  <td className="text-right">{fmtMoeda(l.valorSugerido)}</td>
                  <td className="font-mono text-xs">{l.recomendacao?.formato ?? '—'}</td>
                  <td className="text-right">{l.boloes}</td>
                  <td className="text-right">{l.recomendacao ? fmtMoeda(l.recomendacao.valorCota) : '—'}</td>
                  <td className="text-right">{fmtMoeda(l.lucroEsperado)}</td>
                  <td className={l.recomendacao ? COR_RISCO[l.recomendacao.risco] : ''}>{l.recomendacao ? `${l.recomendacao.risco} (${fmtPct(l.recomendacao.chanceDePrejuizo)} de prejuízo)` : '—'}</td>
                  <td className="text-xs text-zinc-600 dark:text-zinc-400">{l.motivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {!comProntos.length ? (
        <section className="cartao space-y-1">
          <h2 className="font-semibold">Bolões prontos para cadastrar</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Nenhum formato teve lucro esperado positivo entre os bolões parecidos já encerrados em {d.uf}
            {d.ehHoje ? ' cabendo na franquia livre' : ''}: pelo histórico, os bolões assim sobraram mais do que renderam de tarifa. Melhor segurar a franquia ou conferir o
            Vai zerar? perto do fechamento.
          </p>
        </section>
      ) : (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Bolões prontos para cadastrar</h2>
            <p className="text-sm text-zinc-500">
              Por loteria, a opção que mais esgotou em cada faixa de cota entre os bolões parecidos já encerrados em {d.uf} (últimas {Math.round(d.dias / 7)} semanas), só com lucro esperado positivo
              {d.ehHoje ? ' e cabendo na franquia livre agora' : ''}.
            </p>
          </div>
          {comProntos.map((o) => (
            <div key={o.modalidade} className="cartao space-y-3">
              <h3 className="font-semibold">{NOME_MODALIDADE[o.modalidade]}</h3>
              <div className="grid gap-3 md:grid-cols-3">
                {o.prontos.map((p) => (
                  <div key={p.opcao.formato} className="flex flex-col rounded-lg border border-zinc-200 p-3.5 dark:border-zinc-800">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="selo">{NOME_FAIXA[p.faixa]}</span>
                      <span className={COR_RISCO[p.opcao.risco]}>risco {p.opcao.risco}</span>
                    </div>
                    <div className="codigo mt-3 text-[13px] text-zinc-600 dark:text-zinc-400">{p.opcao.formato}</div>
                    <div className="mt-1 text-[22px] font-semibold leading-tight">
                      {fmtMoeda(p.opcao.valorCota)} <span className="text-sm font-normal text-zinc-500">por cota</span>
                    </div>
                    <div className="text-xs text-zinc-500">{fmtMoeda(p.opcao.valorCota + tarifaPorCota(p.opcao.valorCota))} com a tarifa</div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                      <dt className="text-zinc-500">Esgotaram</dt>
                      <dd className="text-right font-medium">
                        {p.esgotaram} de {p.parecidos}
                      </dd>
                      <dt className="text-zinc-500">Bolão</dt>
                      <dd className="text-right">{fmtMoeda(p.opcao.valorBolao)}</dd>
                      <dt className="text-zinc-500">Lucro esperado</dt>
                      <dd className="text-right font-medium">{fmtMoeda(p.opcao.lucroEsperado)}</dd>
                    </dl>
                    <a className="link mt-3 text-sm" href={`/simulador?modalidade=${o.modalidade}&numeros=${p.opcao.dezenas}&jogos=${p.opcao.jogos}&cotas=${p.opcao.cotas}&semente=${Math.floor(Math.random() * 1e9)}`}>
                      Sugerir dezenas
                    </a>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {d.otimizador.map((o) => (
        <section key={o.modalidade} className="cartao space-y-3">
          <h2 className="font-semibold">Otimizador · {NOME_MODALIDADE[o.modalidade]}</h2>
          <p className="text-sm text-zinc-500">Lucro esperado = tarifa x cotas que devem vender + comissão − sobra esperada, sobre bolões parecidos já encerrados. Ordem: lucro por R$ de franquia.</p>
          <div className="overflow-x-auto">
            <table className="tabela tabular min-w-[980px]">
              <thead><tr><th>Formato</th><th className="text-right">Bolão</th><th className="text-right">Cota</th><th className="text-right">Vende</th><th className="text-right">Esgota</th><th className="text-right">Tarifa</th><th className="text-right">Sobra</th><th className="text-right">Lucro esp.</th><th className="text-right">Por R$</th><th className="text-right">Pior 10%</th><th>Risco</th><th className="text-right">Base</th><th className="text-right" title="% vendido na mesma faixa de preço na foto real da vitrine de São Paulo (21/11/2026 16:44, parcial)">Real SP*</th></tr></thead>
              <tbody>
                {o.opcoes.map((a) => (
                  <tr key={a.formato}>
                    <td className="font-mono text-xs">{a.formato}</td><td className="text-right">{fmtMoeda(a.valorBolao)}</td><td className="text-right">{fmtMoeda(a.valorCota)}</td>
                    <td className="text-right">{fmtPct(a.chanceDeVenda)}</td><td className="text-right">{fmtPct(a.chanceDeEsgotar)}</td><td className="text-right">{fmtMoeda(a.tarifaEsperada)}</td>
                    <td className="text-right">{fmtMoeda(a.sobraEsperada)}</td><td className="text-right font-semibold">{fmtMoeda(a.lucroEsperado)}</td><td className="text-right">{fmtPct(a.lucroPorReal, 1)}</td>
                    <td className="text-right">{fmtMoeda(a.lucroP10)}</td><td className={COR_RISCO[a.risco]}>{a.risco}</td>
                    <td className="text-right text-xs text-zinc-500">{a.amostras} {a.base === 'formato' ? 'iguais' : a.base === 'parecidos' ? 'parecidos' : 'Brasil'}</td>
                    <td className="text-right text-xs">{a.referenciaReal ? fmtPct(a.referenciaReal.pctVendido) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="text-xs text-zinc-500">Estimativas a partir da vitrine pública; vendas de terceiros contam como internet. Valores sem tarifa. Não é garantia de venda. * Real SP: % vendido na mesma faixa de preço (com tarifa) na foto da vitrine de São Paulo de 21/11/2026 às 16:44, horas antes do fechamento (parcial).</p>
    </div>
  );
}
