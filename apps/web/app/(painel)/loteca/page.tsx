import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import { CompartilharTexto } from '@/components/CompartilharTexto';
import { fmtInt, fmtMoeda, fmtPct } from '@/lib/formato';
import { analisarLoteca, GRADE_EXEMPLO } from '@/lib/loteca';
import { COMBINACOES_LOTECA } from '@radar/core';
import { fonteDeDados } from '@/lib/fonte-dados';
import { formatosDaModalidade } from '@/lib/mercado';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Loteca' };

const umEm = (p: number) => (p > 0 ? `1 em ${fmtInt(Math.round(1 / p))}` : '—');

export default async function Loteca({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const texto = sp.grade ?? GRADE_EXEMPLO;
  const d = sp.d !== undefined ? Number(sp.d) : undefined;
  const t = sp.t !== undefined ? Number(sp.t) : undefined;
  const valida = d !== undefined && t !== undefined && COMBINACOES_LOTECA.some(([x, y]) => x === d && y === t);
  const a = analisarLoteca(texto, valida ? d : undefined, valida ? t : undefined);
  const mkp = await formatosDaModalidade(fonteDeDados(), 'loteca', { dias: 90 }).catch(() => null);
  const q = (dd: number, tt: number) => `/loteca?${new URLSearchParams({ grade: texto, d: String(dd), t: String(tt) })}`;
  return (
    <div className="space-y-6">
      <CabecalhoPagina titulo="Loteca">
        Chance de cada jogo e a melhor marcação para cada quantidade de duplos e triplos. Com odds, tiramos a margem da casa; sem odds, um modelo de força (Elo + mando + forma).
      </CabecalhoPagina>
      <form method="get" className="cartao space-y-2">
        <label className="flex flex-col gap-1">
          <span className="rotulo">Grade (uma linha por jogo: Time A x Time B; odd 1; odd X; odd 2)</span>
          <textarea name="grade" rows={8} defaultValue={texto} className="campo font-mono text-xs" />
        </label>
        <button className="botao botao-primario" type="submit">Calcular</button>
        {a.jogos.length !== 14 ? <p className="text-sm text-amber-700">A grade precisa de 14 jogos ({a.jogos.length} lidos).</p> : null}
      </form>
      {a.escolhida ? (
        <section className="cartao space-y-3">
          <h2 className="font-semibold">
            Melhor marcação com {a.escolhida.duplos} duplos e {a.escolhida.triplos} triplos · {fmtInt(a.escolhida.apostas)} apostas · {fmtMoeda(a.escolhida.valor)}
          </h2>
          <p className="text-sm">14 acertos: <strong>{umEm(a.escolhida.chance14)}</strong> · 13 acertos: {umEm(a.escolhida.chance13)}</p>
          <CompartilharTexto
            texto={[
              `Loteca: ${a.escolhida.duplos} duplos e ${a.escolhida.triplos} triplos (${fmtInt(a.escolhida.apostas)} apostas, ${fmtMoeda(a.escolhida.valor)})`,
              ...a.jogos.map((j, i) => `${String(i + 1).padStart(2, '0')}. ${j.time1} x ${j.time2}: ${a.escolhida!.jogos[i]!.colunas.join(' ')}`),
              'Aposte com responsabilidade. 18+',
            ].join('\n')}
          />
          <div className="overflow-x-auto">
          <table className="tabela tabular">
            <thead><tr><th>#</th><th>Jogo</th><th className="text-right">1</th><th className="text-right">X</th><th className="text-right">2</th><th>Marcar</th><th className="text-right">Acerta</th></tr></thead>
            <tbody>
              {a.jogos.map((j, i) => {
                const p = a.probs[i]!;
                const m = a.escolhida!.jogos[i]!;
                return (
                  <tr key={i}>
                    <td>{i + 1}</td><td>{j.time1} x {j.time2}{p.fonte === 'odds' ? <span className="ml-1 text-xs text-zinc-500">(odds, margem {fmtPct(p.margem ?? 0, 1)})</span> : null}</td>
                    <td className="text-right">{fmtPct(p['1'])}</td><td className="text-right">{fmtPct(p.X)}</td><td className="text-right">{fmtPct(p['2'])}</td>
                    <td className="font-mono">{m.colunas.join(' ')}{m.tipo !== 'seco' ? <span className="ml-1 text-xs text-sky-700 dark:text-sky-400">{m.tipo}</span> : null}</td>
                    <td className="text-right">{fmtPct(m.chance)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </section>
      ) : null}
      {a.tabela.length ? (
        <section className="cartao space-y-2">
          <h2 className="font-semibold">Todas as combinações do volante</h2>
          <div className="overflow-x-auto">
          <table className="tabela tabular">
            <thead><tr><th>Duplos</th><th>Triplos</th><th className="text-right">Apostas</th><th className="text-right">Valor</th><th className="text-right">14 acertos</th><th className="text-right">13 acertos</th><th /></tr></thead>
            <tbody>
              {a.tabela.map((m) => (
                <tr key={`${m.duplos}-${m.triplos}`} className={a.escolhida && m.duplos === a.escolhida.duplos && m.triplos === a.escolhida.triplos ? 'bg-sky-50 dark:bg-sky-500/10' : ''}>
                  <td>{m.duplos}</td><td>{m.triplos}</td><td className="text-right">{fmtInt(m.apostas)}</td><td className="text-right">{fmtMoeda(m.valor)}</td>
                  <td className="text-right">{umEm(m.chance14)}</td><td className="text-right">{umEm(m.chance13)}</td>
                  <td><a className="link" href={q(m.duplos, m.triplos)}>ver</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="text-xs text-zinc-500">Aposta simples R$ 2,00; o volante exige ao menos 1 duplo ou 1 triplo. Chances são estimativas a partir das odds ou do modelo, não garantia.</p>
        </section>
      ) : null}
      <section className="cartao space-y-2">
        <h2 className="font-semibold">Formatos de Loteca mais colocados no Marketplace (90 dias)</h2>
        {mkp && mkp.formatos.length ? (
          <div className="overflow-x-auto">
            <table className="tabela tabular whitespace-nowrap">
              <thead>
                <tr>
                  <th>Formato</th>
                  <th className="text-right">Bolões</th>
                  <th className="text-right">Lotéricas</th>
                  <th className="text-right">Cota (base)</th>
                  <th className="text-right">Vendido</th>
                </tr>
              </thead>
              <tbody>
                {mkp.formatos.map((f) => (
                  <tr key={f.formato}>
                    <td className="font-mono text-xs">{f.formato}</td>
                    <td className="text-right">
                      {fmtInt(f.boloes)} <span className="text-xs text-zinc-500">{fmtPct(f.participacao)}</span>
                    </td>
                    <td className="text-right">{fmtInt(f.lotericas)}</td>
                    <td className="text-right">{fmtMoeda(f.cotaMediaBase)}</td>
                    <td className="text-right">{fmtPct(f.pctVendido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Sem bolões de Loteca lidos nos últimos 90 dias (aparecem com o coletor acompanhando a Loteca em CAIXA_MODALIDADES).</p>
        )}
        <p className="text-xs text-zinc-500">Código do bolão como a vitrine mostra (jogos, marcações e cotas); % vendido estimado pelas leituras da vitrine.</p>
      </section>
    </div>
  );
}
