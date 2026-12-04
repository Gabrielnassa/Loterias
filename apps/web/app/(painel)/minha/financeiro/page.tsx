import { BotaoImprimir } from '@/components/BotaoImprimir';
import { FormFiltros } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtMoeda, fmtInt, NOME_MODALIDADE } from '@/lib/formato';
import { fechamentosParaConferir, financeiroMkp, MinhaIndisponivel } from '@/lib/minha';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Financeiro MKP' };

const DIA = /^\d{4}-\d{2}-\d{2}$/;

export default async function FinanceiroMkp({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  let d;
  try {
    d = await financeiroMkp(fonteDeDados(), { ...(sp.de && DIA.test(sp.de) ? { de: sp.de } : {}), ...(sp.ate && DIA.test(sp.ate) ? { ate: sp.ate } : {}), loja: sp.loja ?? null });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const q = `de=${d.de}&ate=${d.ate}&loja=${d.loterica.codigoCaixa}`;
  const t = d.total;
  const fechamentos = await fechamentosParaConferir(fonteDeDados(), { de: d.de, ate: d.ate, loja: d.loterica.codigoCaixa }).catch(() => []);
  const maxAbs = Math.max(1, ...d.porDia.map((x) => Math.abs(x.lucro)));
  const cor = (v: number | null) => {
    if (v === null) return undefined;
    const a = 0.15 + 0.6 * Math.min(1, Math.abs(v) / maxAbs);
    return v >= 0 ? `rgba(16, 185, 129, ${a})` : `rgba(244, 63, 94, ${a})`;
  };
  const voltar = `/minha/financeiro?${q}`;
  return (
    <div className="space-y-6">
      <section className="cartao flex flex-wrap items-end justify-between gap-3 print:hidden">
        <FormFiltros>
          <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
          <label className="flex flex-col gap-1">
            <span className="rotulo">De</span>
            <input type="date" name="de" defaultValue={d.de} className="campo" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Até</span>
            <input type="date" name="ate" defaultValue={d.ate} className="campo" />
          </label>
        </FormFiltros>
        <div className="flex gap-2">
          <BotaoImprimir rotulo="Imprimir resumo" />
          <a className="botao" href={`/api/minha/financeiro?${q}&formato=csv`}>CSV</a>
          <a className="botao" href={`/api/minha/financeiro?${q}&formato=xlsx`}>Excel</a>
        </div>
      </section>
      <p className="text-sm text-zinc-500">
        <span className="hidden font-semibold text-zinc-900 print:inline">{d.loterica.nome} · Financeiro MKP · </span>
        {fmtDataCurta(d.de)} a {fmtDataCurta(d.ate)} · prêmios não entram no resultado
      </p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Kpi rotulo="Resultado" valor={fmtMoeda(t.lucro)} detalhe="tarifa − sobra + comissão" />
        <Kpi rotulo="Recebido" valor={fmtMoeda(t.recebidoInternet + t.recebidoBalcao)} detalhe={`internet ${fmtMoeda(t.recebidoInternet)} · balcão ${fmtMoeda(t.recebidoBalcao)}`} />
        <Kpi rotulo="Tarifa + comissão" valor={fmtMoeda(t.tarifa + t.comissao)} detalhe={`comissão ${fmtMoeda(t.comissao)}`} />
        <Kpi rotulo="Custo (sobras)" valor={fmtMoeda(t.sobra)} detalhe={`${fmtInt(t.cotasSobradas)} cotas`} />
        <Kpi rotulo="Cotas vendidas" valor={fmtInt(t.cotasVendidas)} detalhe={`${d.boloes.length} bolões`} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Melhor dia" valor={d.destaques.melhorDia ? fmtMoeda(d.destaques.melhorDia.lucro) : '—'} detalhe={d.destaques.melhorDia ? fmtDataCurta(d.destaques.melhorDia.dia) : 'sem vendas'} />
        <Kpi rotulo="Pior dia" valor={d.destaques.piorDia ? fmtMoeda(d.destaques.piorDia.lucro) : '—'} detalhe={d.destaques.piorDia ? fmtDataCurta(d.destaques.piorDia.dia) : '—'} />
        <Kpi rotulo="Dias" valor={`${d.destaques.diasComLucro} + / ${d.destaques.diasComPrejuizo} −`} detalhe="com lucro / com prejuízo" />
        <Kpi rotulo="Formato mais usado" valor={d.destaques.formatoMaisUsado?.formato ?? '—'} detalhe={d.destaques.formatoMaisUsado ? `${d.destaques.formatoMaisUsado.boloes} bolões · ${fmtMoeda(d.destaques.formatoMaisUsado.lucro)}` : ''} />
      </div>

      <section className="cartao space-y-2 break-inside-avoid">
        <h2 className="font-semibold">Calendário do período</h2>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-zinc-500">
          {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((x) => (
            <div key={x}>{x}</div>
          ))}
        </div>
        {d.calendario.map((semana) => (
          <div key={semana[0]!.dia} className="grid grid-cols-7 gap-1">
            {semana.map((c) => (
              <div
                key={c.dia}
                className={`rounded-md border px-1.5 py-1 text-right ${c.fora ? 'border-transparent opacity-30' : 'border-zinc-200 dark:border-zinc-800'}`}
                style={{ background: cor(c.lucro) }}
                title={c.lucro === null ? undefined : `${fmtDataCurta(c.dia)}: ${fmtMoeda(c.lucro)}`}
              >
                <div className="text-left text-[11px] text-zinc-500">{c.dia.slice(8)}</div>
                <div className="tabular truncate text-xs font-semibold">{c.lucro === null ? '' : fmtMoeda(c.lucro).replace('R$', '').trim()}</div>
              </div>
            ))}
          </div>
        ))}
        <p className="text-xs text-zinc-500">Resultado de cada dia (pelo dia do sorteio): verde = lucro, vermelho = prejuízo; quanto mais forte, maior.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cartao overflow-x-auto">
          <h2 className="mb-2 font-semibold">Dia a dia</h2>
          <table className="tabela">
            <thead>
              <tr><th>Dia</th><th className="text-right">Vendidas</th><th className="text-right">Tarifa</th><th className="text-right">Comissão</th><th className="text-right">Sobra</th><th className="text-right">Resultado</th></tr>
            </thead>
            <tbody className="tabular">
              {d.porDia.map((x) => (
                <tr key={x.dia}>
                  <td>{fmtDataCurta(x.dia)}</td>
                  <td className="text-right">{x.cotasVendidas}</td>
                  <td className="text-right">{fmtMoeda(x.tarifa)}</td>
                  <td className="text-right">{fmtMoeda(x.comissao)}</td>
                  <td className="text-right">{fmtMoeda(x.sobra)}</td>
                  <td className={`text-right ${x.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmtMoeda(x.lucro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="cartao space-y-4">
          <div>
            <h2 className="mb-2 font-semibold">Por loteria</h2>
            <div className="overflow-x-auto">
            <table className="tabela">
              <tbody className="tabular">
                {d.porModalidade.map((x) => (
                  <tr key={x.modalidade}>
                    <td>{NOME_MODALIDADE[x.modalidade]}</td>
                    <td className="text-right">{x.cotasVendidas} cotas</td>
                    <td className={`text-right ${x.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmtMoeda(x.lucro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
          {(['maioresLucros', 'maioresPrejuizos'] as const).map((k) => (
            <div key={k}>
              <h2 className="mb-2 font-semibold">{k === 'maioresLucros' ? 'Maiores lucros' : 'Maiores prejuízos'}</h2>
              <div className="overflow-x-auto">
              <table className="tabela">
                <tbody className="tabular">
                  {d[k].map((b) => (
                    <tr key={b.id}>
                      <td>{fmtDataCurta(b.dia)}</td>
                      <td>{NOME_MODALIDADE[b.modalidade]} {b.concurso}</td>
                      <td className="text-right">{b.cotasVendidas} vendidas · {b.cotasSobradas} sobraram</td>
                      <td className={`text-right ${b.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{fmtMoeda(b.lucro)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              {d[k].length === 0 ? <p className="text-sm text-zinc-500">Nenhum.</p> : null}
            </div>
          ))}
        </section>
      </div>
      {fechamentos.length || sp.erro ? (
        <section id="fechamentos" className="cartao space-y-3 print:hidden">
          <h2 className="font-semibold">Conferir os fechamentos</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Se no fechamento havia cotas &quot;em pagamento&quot; que depois foram pagas (ou voltaram), a sobra lida pela vitrine pode estar errada. Corrija aqui com o número do seu
            relatório; deixe vazio para voltar ao que o coletor leu.
          </p>
          {sp.erro ? <p className="text-sm text-rose-700 dark:text-rose-300">{sp.erro}</p> : sp.ok ? <p className="text-sm text-emerald-700 dark:text-emerald-400">Sobra corrigida.</p> : null}
          <div className="overflow-x-auto">
            <table className="tabela whitespace-nowrap">
              <thead>
                <tr>
                  <th>Bolão</th>
                  <th className="text-right">Cota</th>
                  <th className="text-right">Sobra lida</th>
                  <th>Sobra correta</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {fechamentos.map((f) => (
                  <tr key={f.id}>
                    <td>
                      {NOME_MODALIDADE[f.modalidade]} {f.concurso} <span className="font-mono text-xs">{f.formato}</span>
                    </td>
                    <td className="text-right">{fmtMoeda(f.valorCota)}</td>
                    <td className="text-right">{f.sobraLida}</td>
                    <td>
                      <form method="post" action={`/api/minha/boloes/${f.id}/sobra`} className="flex items-center gap-1">
                        <input type="hidden" name="voltar" value={voltar} />
                        <input name="sobra" type="number" min={0} max={f.cotasDigitais} defaultValue={f.sobraCorrigida ?? ''} placeholder={String(f.sobraLida)} className="campo w-20" />
                        <button className="botao" type="submit">
                          ok
                        </button>
                        {f.sobraCorrigida !== null ? <span className="text-xs text-amber-700 dark:text-amber-400">corrigida</span> : null}
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
