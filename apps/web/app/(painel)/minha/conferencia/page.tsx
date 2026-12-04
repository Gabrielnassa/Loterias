import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtMoeda, NOME_MODALIDADE } from '@/lib/formato';
import { conferenciaMkp, MinhaIndisponivel } from '@/lib/minha';
import { ehModalidade, filtrarConferencia, lerMostrar, lerOrdem, lerPeriodo, NOME_PERIODO_CONFERENCIA, PERIODOS_CONFERENCIA } from '@radar/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conferência MKP' };

export default async function ConferenciaMkp({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  // `dias` é o nome antigo do parâmetro (links salvos continuam valendo)
  const periodo = lerPeriodo(sp.periodo ?? sp.dias);
  const mostrar = lerMostrar(sp.mostrar);
  const ordem = lerOrdem(sp.ordem);
  const modalidade = sp.loteria && ehModalidade(sp.loteria) ? sp.loteria : null;
  let d;
  try {
    d = await conferenciaMkp(fonteDeDados(), { periodo, loja: sp.loja ?? null });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const premiados = d.linhas.filter((l) => l.premioTotal > 0);
  const lista = filtrarConferencia(d.linhas, { mostrar, ordem, modalidade, busca: sp.q ?? null });
  const loterias = [...new Set(d.linhas.map((l) => l.modalidade))];
  const simulado = d.linhas.some((l) => l.origemResultado === 'seed');
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Bolões conferidos" valor={d.linhas.length} detalhe={`${d.resultados} concursos · ${d.de ? `${fmtDataCurta(d.de)} a ${fmtDataCurta(d.ate)}` : `até ${fmtDataCurta(d.ate)}`}`} />
        <Kpi rotulo="Bolões premiados" valor={premiados.length} />
        <Kpi rotulo="Prêmios dos bolões" valor={fmtMoeda(d.totalPremios)} detalhe="clientes + lotérica" />
        <Kpi rotulo="Seu prêmio (sobras)" valor={fmtMoeda(d.totalLoterica)} detalhe="prêmio / cotas x cotas que sobraram" />
      </div>
      <section className="cartao space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <FormFiltros>
            <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
            <Seletor nome="periodo" rotulo="Sorteios de" valor={periodo} opcoes={PERIODOS_CONFERENCIA.map((p) => [p, NOME_PERIODO_CONFERENCIA[p]] as [string, string])} />
            <Seletor nome="mostrar" rotulo="Mostrar" valor={mostrar} opcoes={[['todos', 'Todos'], ['premiados', 'Premiados'], ['seu-premio', 'Com prêmio para a loja']]} />
            <Seletor nome="loteria" rotulo="Loteria" valor={modalidade ?? ''} opcoes={[['', 'Todas'], ...loterias.map((m) => [m, NOME_MODALIDADE[m] ?? m] as [string, string])]} />
            <Seletor nome="ordem" rotulo="Ordem" valor={ordem} opcoes={[['data', 'Mais recentes'], ['premio', 'Maior prêmio'], ['seu-premio', 'Maior prêmio da loja'], ['acertos', 'Mais acertos']]} />
            <label className="flex flex-col gap-1">
              <span className="rotulo">Buscar</span>
              <input name="q" defaultValue={sp.q ?? ''} placeholder="mega 3088, quadra..." className="campo w-44" />
            </label>
            <button className="botao" type="submit">
              Buscar
            </button>
          </FormFiltros>
          <div className="flex gap-2">
            <a className="botao" href={`/api/minha/conferencia?periodo=${periodo}&loja=${d.loterica.codigoCaixa}&formato=csv`}>CSV</a>
            <a className="botao" href={`/api/minha/conferencia?periodo=${periodo}&loja=${d.loterica.codigoCaixa}&formato=xlsx`}>Baixar planilha</a>
          </div>
        </div>
        {simulado ? <p className="text-xs text-amber-700 dark:text-amber-400">Resultados e rateios do seed são SIMULADOS. Com o coletor real, vêm da API oficial da CAIXA.</p> : null}
        <div className="overflow-x-auto">
          <table className="tabela min-w-[900px]">
            <thead>
              <tr>
                <th>Concurso</th><th>Apuração</th><th>Sorteio</th><th>Formato</th><th className="text-right">Acertos</th><th>Faixas</th>
                <th className="text-right">Prêmio do bolão</th><th className="text-right">Por cota</th><th className="text-right">Sobraram</th><th className="text-right">Seu prêmio</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {lista.map((l) => (
                <tr key={l.id} className={l.premioTotal > 0 ? 'bg-emerald-50/60 dark:bg-emerald-500/5' : ''}>
                  <td className="whitespace-nowrap">{NOME_MODALIDADE[l.modalidade]} {l.concurso}</td>
                  <td>{fmtDataCurta(l.dataApuracao)}</td>
                  <td className="font-mono text-xs">{l.sorteio}</td>
                  <td className="whitespace-nowrap font-mono text-xs">{l.formato}</td>
                  <td className="text-right">{l.melhorAcerto ?? '—'}</td>
                  <td className="text-xs">
                    {l.faixasTexto.length ? l.faixasTexto.join(', ') : '—'}
                    {l.avisos.length ? <span className="block text-amber-700 dark:text-amber-400" title={l.avisos.join('\n')}>⚠ {l.avisos.length === 1 ? l.avisos[0] : `${l.avisos.length} avisos: ${l.avisos[0]}…`}</span> : null}
                  </td>
                  <td className="text-right">{fmtMoeda(l.premioTotal)}</td>
                  <td className="text-right">{fmtMoeda(l.premioPorCota)}</td>
                  <td className="text-right">{l.cotasSobradas}/{l.cotasTotal}</td>
                  <td className="text-right font-semibold">{fmtMoeda(l.premioLoterica)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.linhas.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">Nenhum bolão com resultado e jogos no período.</p>
          ) : lista.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">Nenhum bolão com esses filtros.</p>
          ) : lista.length < d.linhas.length ? (
            <p className="pt-2 text-xs text-zinc-500">
              {lista.length} de {d.linhas.length} bolões
            </p>
          ) : null}
          <p className="pt-2 text-xs text-zinc-500">
            Confere as 10 modalidades com o rateio oficial. Trevos, Time do Coração, Mês da Sorte, colunas do Super Sete e palpites da Loteca
            só entram quando o MKP informa a marcação do jogo; sem ela, a faixa fica como aviso e não é somada.
          </p>
        </div>
      </section>
    </div>
  );
}
