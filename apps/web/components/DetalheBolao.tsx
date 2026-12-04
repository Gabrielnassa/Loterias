import { NOME_EVENTO } from '@radar/core';
import type { detalheBolaoMkp } from '@/lib/minha';
import { fmtDataCurta, fmtHora, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';

type Dados = NonNullable<Awaited<ReturnType<typeof detalheBolaoMkp>>>;

const STATUS: Record<string, string> = { a_venda: 'à venda', esgotado: 'esgotado', encerrado: 'encerrado', estornado: 'estornado' };

function Linha({ rotulo, valor, dica }: { rotulo: string; valor: React.ReactNode; dica?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1" title={dica}>
      <dt className="text-zinc-500">{rotulo}</dt>
      <dd className="tabular text-right">{valor}</dd>
    </div>
  );
}

function textoBreakEven(b: Dados['detalhe']['breakEven']['comComissao']): string {
  if (b.cotasFaltando === 0) return 'já empatou';
  if (b.cotasFaltando === null) return 'não empata nem vendendo tudo';
  return `faltam ${b.cotasFaltando} ${b.cotasFaltando === 1 ? 'cota' : 'cotas'} (${fmtPct(b.pctNecessario, 1)} do total)`;
}

/** Detalhe de um bolão da sua lotérica, aberto por `?bolao=` em Bolões MKP. */
export function DetalheBolao({ d, fechar }: { d: Dados; fechar: string }) {
  const x = d.detalhe;
  return (
    <section className="cartao space-y-4" aria-label="Detalhe do bolão">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            {NOME_MODALIDADE[d.modalidade]} {d.concurso} · <span className="codigo">{d.formato}</span>
          </h2>
          <p className="text-sm text-zinc-500">
            {STATUS[d.status] ?? d.status} · entrou na vitrine em {fmtDataCurta(d.entradaEm)} às {fmtHora(d.entradaEm)} · nº na CAIXA <span className="codigo">{d.idCaixa}</span>
          </p>
        </div>
        <a className="botao" href={fechar}>
          Fechar
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <dl className="text-sm">
          <h3 className="rotulo mb-1">Cotas</h3>
          <Linha rotulo="Total" valor={x.cotas.total} />
          <Linha rotulo="Pela internet" valor={x.cotas.internet} />
          <Linha rotulo="No balcão (impressas)" valor={x.cotas.balcao} dica="Contam como vendidas e não entram na franquia" />
          <Linha rotulo="Vendidas na internet" valor={x.cotas.vendidasInternet} />
          <Linha rotulo={x.encerrado ? 'Sobraram' : 'À venda agora'} valor={x.encerrado ? x.cotas.total - x.cotas.vendidas : x.cotas.aVenda} />
        </dl>
        <dl className="text-sm">
          <h3 className="rotulo mb-1">Valores</h3>
          <Linha rotulo="Cota sem tarifa" valor={fmtMoeda(x.cota.base)} />
          <Linha rotulo="Tarifa por cota" valor={fmtMoeda(x.cota.tarifa)} />
          <Linha rotulo="Cota com tarifa" valor={fmtMoeda(x.cota.comTarifa)} />
          <Linha rotulo="Recebido" valor={fmtMoeda(x.financeiro.recebidoInternet + x.financeiro.recebidoBalcao)} />
          <Linha rotulo="Tarifa (sua receita)" valor={fmtMoeda(x.financeiro.tarifa)} />
          <Linha rotulo="Comissão (8,61%)" valor={fmtMoeda(x.financeiro.comissao)} />
          <Linha rotulo={x.encerrado ? 'Sobra' : 'Sobra se fechasse agora'} valor={fmtMoeda(x.financeiro.sobra)} />
          <Linha rotulo="Lucro" valor={<strong className={x.financeiro.lucro < 0 ? 'text-rose-600 dark:text-rose-400' : ''}>{fmtMoeda(x.financeiro.lucro)}</strong>} />
        </dl>
        <dl className="text-sm">
          <h3 className="rotulo mb-1">Break-even</h3>
          <div className="py-1" title="A 1ª cota vendida libera a comissão de 8,61% das apostas">
            <dt className="text-zinc-500">Com a comissão</dt>
            <dd className="tabular">{textoBreakEven(x.breakEven.comComissao)}</dd>
          </div>
          <div className="py-1" title="Só a tarifa paga a sobra">
            <dt className="text-zinc-500">Sem a comissão</dt>
            <dd className="tabular">{textoBreakEven(x.breakEven.semComissao)}</dd>
          </div>
          <h3 className="rotulo mb-1 mt-3">Faixa de preço da cota</h3>
          {x.faixa ? (
            <p className="text-zinc-600 dark:text-zinc-300">
              Na faixa <strong>{x.faixa.nome}</strong>, nos bolões encerrados da {NOME_MODALIDADE[d.modalidade]} (30 dias, {x.faixa.boloes} bolões): sobrou{' '}
              <strong>{fmtPct(x.faixa.pctSobraValor)}</strong> do valor colocado, vendeu {fmtPct(x.faixa.pctVendido)} e {fmtPct(x.faixa.pctEsgotou)} esgotaram.
            </p>
          ) : (
            <p className="text-zinc-500">Ainda sem bolões encerrados nessa faixa de preço.</p>
          )}
        </dl>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="rotulo mb-1">Dezenas</h3>
          {d.jogos.length ? (
            <ol className="space-y-1 text-sm">
              {d.jogos.map((j, i) => (
                <li key={i} className="codigo">
                  {i + 1}. {j.map((n) => String(n).padStart(2, '0')).join(' ')}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-zinc-500">{d.comBanco ? 'O coletor ainda não leu as dezenas deste bolão.' : 'As dezenas aparecem com o sistema completo (banco de dados).'}</p>
          )}
        </div>
        <div>
          <h3 className="rotulo mb-1">O que aconteceu</h3>
          {x.eventos.length ? (
            <div className="overflow-x-auto">
            <table className="tabela text-sm">
              <tbody>
                {x.eventos.map((e, i) => (
                  <tr key={i}>
                    <td className="tabular whitespace-nowrap">
                      {fmtDataCurta(e.em)} {fmtHora(e.em)}
                    </td>
                    <td>
                      {NOME_EVENTO[e.tipo]}
                      {e.quantidade ? ` (${e.quantidade})` : ''}
                      {e.inferido ? <span className="ml-1 text-xs text-zinc-500" title="Deduzido: o bolão sumiu da vitrine em 2 leituras completas seguidas">estimado</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">{d.comBanco ? 'Sem eventos registrados ainda.' : 'O histórico de eventos aparece com o sistema completo (banco de dados).'}</p>
          )}
        </div>
      </div>
      <p className="text-xs text-zinc-500">
        Vendas e horários vêm das leituras da vitrine (diferença entre uma leitura e a próxima). A vitrine não mostra cotas reservadas aguardando confirmação.
      </p>
    </section>
  );
}
