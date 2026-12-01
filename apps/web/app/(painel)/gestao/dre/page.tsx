import Link from 'next/link';
import { lancamentoDeTarifacao, somarMes, ultimoDiaDoMes } from '@radar/core';
import { FormAcao } from '@/components/FormAcao';
import { fonteDeDados } from '@/lib/fonte-dados';
import { financeiroMkp } from '@/lib/minha';
import { GestaoTopo, SemGestao } from '@/components/GestaoNav';
import { contexto } from '@/lib/contexto';
import { fmtMoeda, fmtPct } from '@/lib/formato';
import { repositorioGestao } from '@/lib/gestao/ativo';
import { ErroGestao, painelDre } from '@/lib/gestao/servico';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'DRE mensal' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;

export default async function Dre({ searchParams }: Props) {
  const sp = await searchParams;
  const repo = repositorioGestao();
  const ctx = await contexto();
  if (!repo || !ctx) return <SemGestao />;
  let d;
  try {
    d = await painelDre(repo, ctx, { mes: sp.mes });
  } catch (e) {
    if (e instanceof ErroGestao) return <div className="cartao text-sm">{e.message}</div>;
    throw e;
  }
  const varias = d.lojas.length > 1;
  // tarifação: o resultado do Financeiro MKP do mês de cada loja, pronto para lançar no DRE (sem duplicar)
  const tarifacao = await Promise.all(
    d.lojas.map(async (l) => {
      const f = await financeiroMkp(fonteDeDados(), { de: `${d.mes}-01`, ate: ultimoDiaDoMes(d.mes), loja: l.codigo }).catch(() => null);
      if (!f) return { loja: l, total: null, proposta: null };
      const proposta = lancamentoDeTarifacao(d.mes, f.total, d.lancamentos.filter((x) => x.loja === l.codigo));
      return { loja: l, total: f.total, proposta };
    }),
  );
  return (
    <div className="space-y-6">
      <GestaoTopo
        ctx={ctx}
        atual="/gestao/dre"
        seletor={false}
        titulo="DRE mensal"
        subtitulo={`${nomeMes(d.mes)} · ${varias ? `${d.lojas.length} lotéricas, consolidado` : d.lojas[0]?.nome}`}
        extra={
          <div className="flex items-center gap-2 text-sm">
            <Link className="botao" href={`/gestao/dre?mes=${somarMes(d.mes, -1)}`}>
              ‹ anterior
            </Link>
            <Link className="botao" href={`/gestao/dre?mes=${somarMes(d.mes, 1)}`}>
              seguinte ›
            </Link>
            <a className="botao" href={`/api/gestao/dre?mes=${d.mes}&formato=csv`}>
              CSV
            </a>
          </div>
        }
      />
      <section className="cartao overflow-x-auto">
        <table className="tabela min-w-[560px]">
          <thead>
            <tr>
              <th />
              {varias ? d.lojas.map((l) => <th key={l.codigo} className="text-right">{l.nome}</th>) : null}
              <th className="text-right">{varias ? 'Total' : 'Valor'}</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {d.linhas.map((l) => (
              <tr key={l.chave} className={l.nivel === 'item' ? '' : 'font-semibold'}>
                <td className={l.nivel === 'item' ? 'pl-6 text-zinc-600 dark:text-zinc-400' : ''}>{l.nome}</td>
                {varias ? d.lojas.map((j) => <td key={j.codigo} className={`text-right ${(l.porLoja[j.codigo] ?? 0) < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{fmtMoeda(l.porLoja[j.codigo] ?? 0)}</td>) : null}
                <td className={`text-right ${l.total < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{fmtMoeda(l.total)}</td>
              </tr>
            ))}
            <tr className="text-zinc-500">
              <td>Margem sobre a receita bruta</td>
              {varias ? d.lojas.map((j) => <td key={j.codigo} className="text-right">{fmtPct(d.margem[j.codigo], 1)}</td>) : null}
              <td className="text-right">{fmtPct(d.margem.total, 1)}</td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="cartao space-y-3">
        <h2 className="font-semibold">Tarifação dos bolões (Financeiro MKP)</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">O resultado dos bolões no mês (tarifa das cotas vendidas − sobra + comissão), calculado no Financeiro MKP. Lance no DRE uma vez por mês; se já lançou &quot;Tarifas de bolão&quot; à mão, não precisa.</p>
        <div className="overflow-x-auto">
          <table className="tabela tabular min-w-[640px]">
            <thead>
              <tr>
                <th>Lotérica</th>
                <th className="text-right">Tarifa</th>
                <th className="text-right">Comissão</th>
                <th className="text-right">Sobra</th>
                <th className="text-right">Resultado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tarifacao.map((t) => (
                <tr key={t.loja.codigo}>
                  <td>{t.loja.nome}</td>
                  {t.total ? (
                    <>
                      <td className="text-right">{fmtMoeda(t.total.tarifa)}</td>
                      <td className="text-right">{fmtMoeda(t.total.comissao)}</td>
                      <td className="text-right">{fmtMoeda(t.total.sobra)}</td>
                      <td className={`text-right font-medium ${t.total.tarifa + t.total.comissao - t.total.sobra < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmtMoeda(t.total.tarifa + t.total.comissao - t.total.sobra)}</td>
                      <td className="text-right">
                        {t.proposta ? (
                          <FormAcao acao="/api/gestao" className="inline-flex">
                            <input type="hidden" name="acao" value="lancamento" />
                            <input type="hidden" name="loja" value={t.loja.codigo} />
                            <input type="hidden" name="tipo" value={t.proposta.dados.tipo} />
                            <input type="hidden" name="categoria" value={t.proposta.dados.categoria} />
                            <input type="hidden" name="descricao" value={t.proposta.dados.descricao} />
                            <input type="hidden" name="valor" value={String(t.proposta.dados.valor)} />
                            <input type="hidden" name="dia" value={t.proposta.dia} />
                            <input type="hidden" name="forma" value="banco" />
                            <button type="submit" className="botao h-8 text-xs">
                              Lançar no DRE
                            </button>
                          </FormAcao>
                        ) : (
                          <span className="text-xs text-zinc-500">já lançado no mês</span>
                        )}
                      </td>
                    </>
                  ) : (
                    <td colSpan={5} className="text-sm text-zinc-500">
                      sem bolões do Marketplace no mês (ou sem banco)
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-zinc-500">
        Regime de caixa: receitas e despesas pelo dia do lançamento. A arrecadação da CAIXA (o dinheiro dos jogos e pagamentos) não é receita da lotérica e não entra; as quebras de caixa (faltas e
        sobras dos fechamentos) entram porque a loja cobre as faltas.
      </p>
    </div>
  );
}
