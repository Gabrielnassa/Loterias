import Link from 'next/link';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { Contagem } from '@/components/Contagem';
import { DIAS_SEMANA, fmtAtraso, fmtDataCurta, fmtHora, fmtMoeda, fmtPct } from '@/lib/formato';
import { ehModalidade, isodowDoDia, diaSP } from '@radar/core';
import { MinhaIndisponivel, posicaoMinha } from '@/lib/minha';
import { planoDaAberturaPorPagina } from '@/lib/plano-abertura';
import { NOME_MODALIDADE } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Posição na abertura' };

const COR = { rapido: 'faixa-pag1', medio: 'faixa-pag2-3', lento: 'faixa-pag4+' } as const;
const NOME = { rapido: 'rápido', medio: 'médio', lento: 'lento' } as const;
const fmtPag = (x: number | null) => (x === null ? '—' : x.toFixed(1).replace('.', ','));
const NIVEL: Record<string, [string, string]> = {
  baixa: ['baixa', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200'],
  media: ['média', 'bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-200'],
  alta: ['alta', 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'],
  'muito-alta': ['muito alta', 'bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200'],
};

export default async function PosicaoNaAbertura({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const dias = Number(sp.dias) || 30;
  let d;
  let plano;
  try {
    d = await posicaoMinha(fonteDeDados(), { dias, loja: sp.loja ?? null, modalidade: sp.loteria && ehModalidade(sp.loteria) ? sp.loteria : null });
    plano = await planoDaAberturaPorPagina(fonteDeDados(), { loja: sp.loja ?? null, franquia: sp.franquia ? Number(sp.franquia) : null, escopo: sp.escopo === 'brasil' ? 'brasil' : 'uf' });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const r = d.resumo;
  const primeiroIsodow = d.calendario[0]?.isodow ?? 1;
  const p = d.planejamento;
  const dowProxima = isodowDoDia(diaSP(d.proxima.t0));
  const concProxima = d.concorrencia.find((c) => c.isodow === dowProxima);
  return (
    <div className="space-y-6">
      <section className="cartao">
        <FormFiltros>
          <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
          <Seletor nome="dias" rotulo="Período" valor={String(d.dias)} opcoes={[['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias']]} />
          <Seletor nome="loteria" rotulo="Loteria" valor={d.modalidade ?? ''} opcoes={[['', 'Todas'], ...d.modalidades.map((m) => [m, NOME_MODALIDADE[m]] as [string, string])]} />
        </FormFiltros>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Aberturas em que entrou" valor={`${r.minhas}/${r.aberturas}`} />
        <Kpi rotulo="Na pág. 1 da UF" valor={fmtPct(r.pctPagina1Uf)} />
        <Kpi rotulo="Página média na UF" valor={fmtPag(r.paginaMediaUf)} detalhe={`outras lotéricas da UF: ${fmtPag(r.paginaMediaUfOutras)}`} />
        <Kpi rotulo="Abriu rápido?" valor={`${r.rapidas} rápidas`} detalhe={`${r.medias} médias · ${r.lentas} lentas`} />
      </div>
      <section className="cartao space-y-2 border-sky-600/40 dark:border-sky-400/30">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">
            Próxima abertura: {DIAS_SEMANA[dowProxima - 1]} {fmtDataCurta(d.proxima.t0)} às {fmtHora(d.proxima.t0).slice(0, 5)}
          </h2>
          <span className="text-sm">
            {d.proxima.emAndamento ? 'em andamento' : <Contagem alvo={d.proxima.t0.toISOString()} rotulo="faltam" agora={fonteDeDados().agora().toISOString()} />}
          </span>
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Concorrência nesse dia na sua UF:{' '}
          {concProxima?.nivel ? (
            <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${NIVEL[concProxima.nivel]![1]}`}>{NIVEL[concProxima.nivel]![0]}</span>
          ) : (
            'sem histórico'
          )}
          {concProxima?.mediaLotericas ? ` (em média ${String(concProxima.mediaLotericas).replace('.', ',')} lotéricas entram)` : ''}
          {p.paginaTipica ? ` · sua página típica na UF: ${p.paginaTipica}` : ''}. O horário é o padrão (feriados e concursos especiais mudam).
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="cartao space-y-3">
          <h2 className="font-semibold">Planejamento da abertura (30 dias)</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="rotulo">Página típica na UF</div>
              <div className="visor text-2xl font-semibold">{p.paginaTipica ?? '—'}</div>
              <div className="text-xs text-zinc-500">mediana do seu 1º bolão · {p.aberturas} aberturas</div>
            </div>
            <div>
              <div className="rotulo">Atraso mediano</div>
              <div className="visor text-2xl font-semibold">{fmtAtraso(p.atrasoMedianoS)}</div>
              <div className="text-xs text-zinc-500">depois do horário de abertura</div>
            </div>
            <div>
              <div className="rotulo">Modo seguro</div>
              <div className="visor text-2xl font-semibold">{p.seguro ? fmtMoeda(p.seguro.valor) : '—'}</div>
              <div className="text-xs text-zinc-500">{p.seguro ? `${fmtPct(p.seguro.pctFranquia)} da franquia de ${fmtMoeda(d.franquiaLimite)}` : 'sem histórico com resultado'}</div>
            </div>
            <div>
              <div className="rotulo">Modo arriscado</div>
              <div className="visor text-2xl font-semibold">{p.arriscado ? fmtMoeda(p.arriscado.valor) : '—'}</div>
              <div className="text-xs text-zinc-500">{p.arriscado ? `${fmtPct(p.arriscado.pctFranquia)} da franquia` : ''}</div>
            </div>
          </div>
          <p className="text-xs text-zinc-500">
            Quanto colocar na 1ª hora da abertura. Seguro = o valor típico das aberturas que venderam ao menos 80%; arriscado = o mais alto que ainda vendeu ao menos 60%.
            {p.base === 'uf' ? ' Você tem poucas aberturas com resultado: a conta usa as lotéricas da sua UF.' : ''} A franquia da abertura conta no dia (janela até 23h). Estimativa, não garantia.
          </p>
        </section>
        <section className="cartao space-y-2">
          <h2 className="font-semibold">Concorrência por dia da semana (8 semanas, UF)</h2>
          <div className="overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Dia</th>
                <th className="text-right">Aberturas</th>
                <th className="text-right">Lotéricas por abertura</th>
                <th>Concorrência</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {d.concorrencia.map((c) => (
                <tr key={c.isodow} className={c.isodow === dowProxima ? 'font-semibold' : undefined}>
                  <td>{DIAS_SEMANA[c.isodow - 1]}</td>
                  <td className="text-right">{c.aberturas}</td>
                  <td className="text-right">{c.mediaLotericas === null ? '—' : String(c.mediaLotericas).replace('.', ',')}</td>
                  <td>{c.nivel ? <span className={`rounded px-1.5 py-0.5 text-xs ${NIVEL[c.nivel]![1]}`}>{NIVEL[c.nivel]![0]}</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="text-xs text-zinc-500">Comparado com a média dos dias: abaixo de 75% = baixa, até 100% = média, até 125% = alta, acima = muito alta.</p>
        </section>
      </div>

      {d.paginaBrasil.length ? (
        <section className="cartao space-y-3">
          <h2 className="font-semibold">Página Brasil na abertura, por loteria</h2>
          <div className="overflow-x-auto">
            <table className="tabela tabular text-xs">
              <thead>
                <tr>
                  <th>Loteria</th>
                  {d.paginaBrasil[0]!.dias.map((x) => (
                    <th key={x.dia} className="px-1 text-center">
                      {x.dia.slice(8)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.paginaBrasil.map((l) => (
                  <tr key={l.modalidade}>
                    <td className="whitespace-nowrap">{NOME_MODALIDADE[l.modalidade]}</td>
                    {l.dias.map((x) => (
                      <td key={x.dia} className="px-0.5 py-1 text-center">
                        {x.paginaBrasil !== null ? (
                          <span title={`${x.dia.split('-').reverse().join('/')}: pág. ${x.paginaBrasil} no Brasil`} className={`inline-block min-w-7 rounded px-1 py-0.5 ${x.paginaBrasil <= 2 ? 'faixa-pag1' : x.paginaBrasil <= 9 ? 'faixa-pag2-3' : 'faixa-pag4+'}`}>
                            {x.paginaBrasil}
                          </span>
                        ) : x.houveAbertura ? (
                          <span title="houve abertura e a loja não entrou na 1ª meia hora" className="text-zinc-400">·</span>
                        ) : (
                          <span className="text-zinc-200 dark:text-zinc-800">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-zinc-500">Página da vitrine Brasil em que entrou o seu 1º bolão de cada loteria (últimos {Math.min(d.dias, 30)} dias). Verde = págs. 1–2, amarelo = 3–9, vermelho = 10 ou depois; ponto = houve abertura e você não entrou.</p>
        </section>
      ) : null}

      <section className="cartao space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-semibold">Plano da abertura por faixa de página</h2>
            <p className="max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
              Para cair em cada faixa da vitrine ({plano.escopo === 'brasil' ? 'Brasil' : `UF ${d.loterica.uf}`}): a que horas costuma entrar o 1º bolão de quem cai ali e, por loteria, o formato que mais esgotou
              nas aberturas dos últimos 45 dias ({plano.entradas.toLocaleString('pt-BR')} primeiros bolões de concursos encerrados). Um bolão por loteria: o 2º da loja já vai para a 2ª fila.
            </p>
          </div>
          <FormFiltros>
            <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
            <input type="hidden" name="dias" value={String(d.dias)} />
            {d.modalidade ? <input type="hidden" name="loteria" value={d.modalidade} /> : null}
            <label className="flex flex-col gap-1">
              <span className="rotulo">Franquia livre (R$)</span>
              <input type="number" name="franquia" min={0} step={50} defaultValue={Math.round(plano.franquiaLivre)} className="campo w-32" />
            </label>
            <Seletor nome="escopo" rotulo="Página na" valor={plano.escopo} opcoes={[['uf', 'UF'], ['brasil', 'Brasil']]} />
          </FormFiltros>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {plano.faixas.map((f) => (
            <div key={f.faixa} className="flex flex-col rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold">{f.faixa === '10+' ? 'Pág. 10 ou depois' : `Págs. ${f.faixa.replace('-', ' a ')}`}</h3>
                <span className={`selo ${f.faixa === '1-2' ? 'faixa-pag1' : f.faixa === '3-9' ? 'faixa-pag2-3' : 'faixa-pag4+'}`}>{f.faixa === '1-2' ? 'zona quente' : f.faixa === '3-9' ? 'visível' : 'pouca visibilidade'}</span>
              </div>
              <p className="mt-1 text-[13px] text-zinc-600 dark:text-zinc-400">
                Quem cai aqui entra em média {f.atrasoMedianoS === null ? '—' : fmtAtraso(f.atrasoMedianoS)} depois do horário · base: {f.base === 'cidade' ? d.loterica.cidade : f.base === 'uf' ? d.loterica.uf : 'Brasil'} ({f.entradas})
              </p>
              {f.itens.length ? (
                <div className="overflow-x-auto">
                <table className="tabela mt-3 text-[13px]">
                  <thead>
                    <tr>
                      <th>Loteria</th>
                      <th>Formato</th>
                      <th className="text-right">Cota</th>
                      <th className="text-right">Esgotou</th>
                    </tr>
                  </thead>
                  <tbody>
                    {f.itens.map((it) => (
                      <tr key={it.modalidade} className={it.cabe ? '' : 'text-zinc-400 dark:text-zinc-500'} title={it.cabe ? undefined : 'não cabe na franquia livre'}>
                        <td className="whitespace-nowrap">{NOME_MODALIDADE[it.modalidade]}</td>
                        <td className="codigo whitespace-nowrap text-xs">{it.formato}</td>
                        <td className="text-right">{fmtMoeda(it.valorCota)}</td>
                        <td className="text-right">
                          {it.esgotaram}/{it.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              ) : (
                <p className="mt-3 text-sm text-zinc-500">Sem entradas nesta faixa no período.</p>
              )}
              <p className="mt-auto pt-3 text-[13px]">
                No plano: <strong className="font-semibold">{fmtMoeda(f.valorNoPlano)}</strong> de {fmtMoeda(plano.franquiaLivre)} livres
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-zinc-500">Cota sem a tarifa. Em cinza, o que não cabe na franquia livre (quem mais esgota entra primeiro). Estimativa pelas leituras da vitrine, não garantia de página nem de venda.</p>
      </section>

      <section className="cartao overflow-x-auto">
        <h2 className="mb-2 font-semibold">Por dia da semana</h2>
        <table className="tabela min-w-[640px]">
          <thead>
            <tr><th>Dia</th><th className="text-right">Aberturas</th><th className="text-right">Você entrou</th><th className="text-right">Pág. 1 (UF)</th><th className="text-right">Sua pág. média</th><th className="text-right">Outras (UF)</th><th className="text-right">Atraso mediano</th></tr>
          </thead>
          <tbody className="tabular">
            {d.porDiaSemana.map((x) => (
              <tr key={x.isodow}>
                <td>{DIAS_SEMANA[x.isodow - 1]}</td>
                <td className="text-right">{x.aberturas}</td>
                <td className="text-right">{x.minhas}</td>
                <td className="text-right">{fmtPct(x.pctPagina1Uf)}</td>
                <td className="text-right">{fmtPag(x.paginaMediaUf)}</td>
                <td className="text-right">{fmtPag(x.paginaMediaUfOutras)}</td>
                <td className="text-right">{fmtAtraso(x.atrasoMedianoS)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="cartao">
        <h2 className="mb-2 font-semibold">Abriu rápido? (rápido até 1 min, médio até 2 min, lento depois)</h2>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {DIAS_SEMANA.map((x) => (
            <div key={x} className="rotulo">{x}</div>
          ))}
          {Array.from({ length: primeiroIsodow - 1 }, (_, i) => <div key={`v${i}`} />)}
          {d.calendario.map((c) => (
            <div key={c.dia}>
              {c.participou ? (
                <Link href={`/aberturas/${c.aberturaId}`} className={`${COR[c.velocidade!]} tabular block rounded-md px-1 py-1.5`} title={`${c.hora} · ${fmtAtraso(c.atrasoS)} · ${c.posUf}º na UF`}>
                  <span className="block font-semibold">{fmtDataCurta(c.dia)}</span>
                  <span className="block">{NOME[c.velocidade!]} · p{c.paginaUf}</span>
                </Link>
              ) : (
                <span className={`block rounded-md px-1 py-1.5 ${c.houveAbertura ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800/60' : 'text-zinc-300 dark:text-zinc-700'}`}>
                  <span className="block">{fmtDataCurta(c.dia)}</span>
                  <span className="block">{c.houveAbertura ? 'não abriu' : '·'}</span>
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">Só o 1º bolão da 1ª hora conta; quem entrou mais de 30 min depois de T0 não participou.</p>
      </section>
    </div>
  );
}
