import Link from 'next/link';
import { Contagem } from '@/components/Contagem';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtHora, fmtInt, fmtMoeda, NOME_MODALIDADE } from '@/lib/formato';
import { lerFiltro, panoramaLoterias } from '@/lib/mercado';
import { contexto } from '@/lib/contexto';
import { podeInformarPremio } from '@/lib/premio';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Estatísticas: Loterias' };

const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];

export default async function EstatisticasLoterias({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const d = await panoramaLoterias(fonteDeDados(), { filtro: lerFiltro({ uf: sp.uf ?? null }) });
  const q = sp.uf ? `uf=${sp.uf}&` : '';
  // prêmio do próximo concurso: dá para informar enquanto a CAIXA não publica o estimado (some quando o oficial sai)
  const informar = fonteDeDados().tipo === 'postgres' && podeInformarPremio(await contexto());
  const voltar = `/estatisticas${sp.uf ? `?uf=${sp.uf}` : ''}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Estatísticas › Loterias</h1>
          <p className="text-sm text-zinc-500">Panorama {sp.uf ? `de ${sp.uf}` : 'nacional'} no último retrato ({fmtHora(d.em)}) · <Link className="link" href="/estatisticas/lotericas">Lotéricas</Link></p>
          {sp.ok === 'premio-informado' ? <p className="mt-1 text-sm text-sky-700 dark:text-sky-300">Prêmio informado: vale até a CAIXA publicar o estimado.</p> : sp.ok === 'premio-apagado' ? <p className="mt-1 text-sm text-sky-700 dark:text-sky-300">Prêmio informado apagado.</p> : null}
          {sp.erro ? <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{sp.erro}</p> : null}
        </div>
        <div className="flex gap-2">
          <a className="botao" href={`/api/estatisticas/loterias?${q}formato=csv`}>CSV</a>
          <a className="botao" href={`/api/estatisticas/loterias?${q}formato=xlsx`}>Excel</a>
        </div>
      </div>
      <section className="cartao space-y-4">
        <FormFiltros>
          <Seletor nome="uf" rotulo="UF" valor={sp.uf ?? ''} opcoes={[['', 'Brasil'], ...UFS.map((u) => [u, u] as [string, string])]} />
        </FormFiltros>
        <div className="overflow-x-auto">
          <table className="tabela tabular min-w-[1080px]">
            <thead><tr><th>Loteria</th><th className="text-right">Concurso</th><th className="text-right">Prêmio estimado</th><th className="text-right">Fecha em</th><th className="text-right">Bolões à venda</th><th className="text-right">Cotas à venda</th><th className="text-right">Total inserido</th><th className="text-right">Ainda à venda</th><th className="text-right" title="lotéricas com bolão à venda agora">Lotéricas agora</th><th className="text-right" title="lotéricas que puseram ao menos um bolão neste concurso">No ciclo</th><th className="text-right">Esgotados</th></tr></thead>
            <tbody>
              {d.linhas.map((l) => (
                <tr key={l.modalidade} className={l.modalidade === 'total' ? 'font-semibold' : ''}>
                  <td>{l.modalidade === 'total' ? 'Total' : <Link className="link" href={`/mercado/filas?concurso=${l.modalidade}-${l.concurso}${sp.uf ? `&uf=${sp.uf}` : ''}`}>{NOME_MODALIDADE[l.modalidade]}</Link>}</td>
                  <td className="text-right">{l.concurso ?? ''}</td>
                  <td className="text-right">
                    {l.premioEstimado ? fmtMoeda(l.premioEstimado) : l.modalidade === 'total' ? '' : '—'}
                    {l.premioOrigem === 'informado' ? <span className="ml-1 text-xs text-zinc-500" title="Informado no sistema; vale até a CAIXA publicar o estimado">(informado)</span> : null}
                    {informar && l.modalidade !== 'total' && l.concurso && l.premioOrigem !== 'caixa' ? (
                      <details className="mt-1 text-left text-xs">
                        <summary className="cursor-pointer text-zinc-500">{l.premioOrigem === 'informado' ? 'corrigir' : 'informar'}</summary>
                        <form method="post" action="/api/concursos/premio" className="mt-1 flex gap-1">
                          <input type="hidden" name="modalidade" value={l.modalidade} />
                          <input type="hidden" name="concurso" value={l.concurso} />
                          <input type="hidden" name="voltar" value={voltar} />
                          <input name="valor" className="campo h-8 w-32" placeholder="3,5 milhões" aria-label="Prêmio estimado" />
                          <button type="submit" className="botao h-8">OK</button>
                        </form>
                      </details>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap text-right text-xs [&_.visor]:text-sm">{l.fechaEm && l.fechaEm.getTime() > d.em.getTime() ? <Contagem alvo={l.fechaEm.toISOString()} agora={d.em.toISOString()} /> : ''}</td>
                  <td className="text-right">{fmtInt(l.boloes)}</td><td className="text-right">{fmtInt(l.cotas)}</td>
                  <td className="text-right">{fmtMoeda(l.valorInserido)}</td><td className="text-right">{fmtMoeda(l.valorAVenda)}</td><td className="text-right">{fmtInt(l.lotericas)}</td><td className="text-right">{fmtInt(l.lotericasNoCiclo)}</td><td className="text-right">{fmtInt(l.esgotados)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-zinc-500">Estimativas a partir de leituras da vitrine pública. Valores sem tarifa. No ciclo = lotéricas que puseram ao menos um bolão no concurso, à venda ou já esgotado. Prêmio estimado = o divulgado pela CAIXA no resultado anterior (com banco). Retirados e cancelados não aparecem: a vitrine pública não diferencia de esgotado.</p>
    </div>
  );
}
