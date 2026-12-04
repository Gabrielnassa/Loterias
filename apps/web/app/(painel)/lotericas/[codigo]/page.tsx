import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { GradeAberturas, LegendaFaixas } from '@/components/GradeAberturas';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { DIAS_SEMANA, fmtAtraso, fmtMoeda, fmtPct, NOME_ESCOPO, NOME_MODALIDADE } from '@/lib/formato';
import { concorrentesSugeridos, fichaAberturas, lerEscopo, lerModalidade, lerSemanas } from '@/lib/servico';
import { abertosDaLoterica, franquiaHojeDaLoterica } from '@/lib/mercado';
import { tarifaPorCota } from '@radar/core';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ codigo: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props) {
  const l = await fonteDeDados().loterica((await params).codigo);
  return { title: l ? `${l.nome} — Aberturas` : 'Lotérica' };
}

function Variacao({ v, menorMelhor = false, sufixo = '', parcial = false }: { v: number | null; menorMelhor?: boolean; sufixo?: string; parcial?: boolean }) {
  if (parcial) return <span>semana em andamento</span>;
  if (v === null || Math.abs(v) < 0.05) return <span>estável</span>;
  const bom = menorMelhor ? v < 0 : v > 0;
  return (
    <span className={bom ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
      {v > 0 ? '+' : ''}
      {v.toFixed(1).replace('.', ',')}
      {sufixo} vs. média das 4 anteriores
    </span>
  );
}

export default async function FichaLoterica({ params, searchParams }: Props) {
  const { codigo } = await params;
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const escopo = lerEscopo(sp.escopo);
  const modalidade = lerModalidade(sp.modalidade);
  const semanas = lerSemanas(sp.semanas);
  const f = await fichaAberturas(fonte, codigo, { escopo, modalidade, semanas });
  if (!f) notFound();
  const [concorrentes, abertos, franquia] = await Promise.all([
    concorrentesSugeridos(fonte, codigo, 5),
    abertosDaLoterica(fonte, f.loterica.codigoCaixa).catch(() => []),
    franquiaHojeDaLoterica(fonte, f.loterica.codigoCaixa).catch(() => null),
  ]);
  const { loterica: l, resumo, tendencia, chanceAmanha } = f;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="rotulo">Lotérica {l.codigoCaixa}</div>
          <h1 className="text-2xl font-semibold">{l.nome}</h1>
          <p className="text-sm text-zinc-500">
            {l.bairro ? `${l.bairro} · ` : ''}
            {l.cidade}/{l.uf}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link className="botao" href={`/comparar?codigos=${[l.codigoCaixa, ...concorrentes].join(',')}`}>
            Comparar com concorrentes
          </Link>
          <Link className="botao" href={`/ao-vivo?uf=${l.uf}&destaque=${l.codigoCaixa}`}>
            Ao vivo na abertura
          </Link>
          <a className="botao" href={`/api/lotericas/${l.codigoCaixa}/aberturas?semanas=${semanas}&modalidade=${modalidade}&escopo=${escopo}`}>
            JSON (API)
          </a>
        </div>
      </div>

      <section className="cartao space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">
            Bolões abertos agora <span className="text-sm font-normal text-zinc-500">({abertos.length})</span>
          </h2>
          <Link className="link text-sm" href={`/mercado/vitrine?q=${l.codigoCaixa}`}>
            ver na vitrine
          </Link>
        </div>
        {abertos.length ? (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Concurso</th>
                  <th>Formato</th>
                  <th className="text-right">Fila</th>
                  <th className="text-right">Cota</th>
                  <th className="text-right">Restam</th>
                  <th className="text-right">Cidade</th>
                  <th className="text-right">UF</th>
                  <th className="text-right">Brasil</th>
                </tr>
              </thead>
              <tbody>
                {abertos.map(({ bolao: b, disponiveis, colocacao: c }) => (
                  <tr key={b.id}>
                    <td>
                      {NOME_MODALIDADE[b.modalidade]} <span className="tabular text-xs text-zinc-500">{b.concurso}</span>
                    </td>
                    <td className="font-mono text-xs">
                      {b.jogos}J-{b.dezenas}D-{b.cotasTotal}C
                    </td>
                    <td className="tabular text-right">{b.fila}ª</td>
                    <td className="tabular text-right" title="com a tarifa de serviço">
                      {fmtMoeda(b.valorCotaBase + tarifaPorCota(b.valorCotaBase))}
                    </td>
                    <td className="tabular text-right">
                      {disponiveis}/{b.cotasTotal}
                    </td>
                    <td className="tabular text-right">
                      {c.cidade.posicao}º <span className="text-xs text-zinc-500">p{c.cidade.pagina}</span>
                    </td>
                    <td className="tabular text-right">
                      {c.uf.posicao}º <span className="text-xs text-zinc-500">p{c.uf.pagina}</span>
                    </td>
                    <td className="tabular text-right">
                      {c.brasil.posicao}º <span className="text-xs text-zinc-500">p{c.brasil.pagina}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Nenhum bolão desta lotérica à venda agora.</p>
        )}
      </section>

      <nav className="flex gap-4 border-b border-zinc-200 text-sm dark:border-zinc-800" aria-label="Abas da ficha">
        <span className="-mb-px border-b-2 border-sky-500 pb-2 font-medium">Aberturas</span>
        <Link className="pb-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" href={`/estatisticas/lotericas/${l.codigoCaixa}`}>
          Vendas, lucro e perfil
        </Link>
      </nav>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
        <Kpi rotulo={`Aberturas (${semanas} sem.)`} valor={`${resumo.participacoes}/${resumo.aberturasOcorridas}`} detalhe={`${fmtPct(resumo.taxa)} das aberturas`} />
        <Kpi
          rotulo="Nesta semana"
          valor={tendencia.participacoes.atual}
          detalhe={
            <>
              média das 4 anteriores: {tendencia.participacoes.mediaAnteriores?.toFixed(1).replace('.', ',') ?? '—'}
              {tendencia.participacoes.semanaParcial ? ' (semana em andamento)' : null}
            </>
          }
        />
        <Kpi rotulo="Atraso mediano" valor={fmtAtraso(resumo.atrasoMedianoS)} detalhe={<Variacao v={tendencia.atrasoMedianoS.variacao} menorMelhor sufixo=" s" />} />
        <Kpi rotulo={`Melhor colocação (${NOME_ESCOPO[escopo]})`} valor={resumo.melhorPosicao ? `${resumo.melhorPosicao}º` : '—'} detalhe={resumo.posicaoMediana !== null ? `mediana ${Math.round(resumo.posicaoMediana)}º` : undefined} />
        <Kpi rotulo="Na página 1" valor={fmtPct(resumo.pctPagina1)} detalhe={`escopo: ${NOME_ESCOPO[escopo]}`} />
        <Kpi
          rotulo={`Chance de abrir amanhã (${DIAS_SEMANA[chanceAmanha.isodow - 1]})`}
          valor={fmtPct(chanceAmanha.chance)}
          detalhe={`abriu em ${chanceAmanha.semanasQueAbriu} de ${chanceAmanha.semanasComAbertura} semanas`}
        />
        {franquia ? (
          <Kpi
            rotulo="Franquia usada hoje*"
            valor={fmtMoeda(franquia.usado)}
            detalhe={`${franquia.boloes} ${franquia.boloes === 1 ? 'bolão' : 'bolões'} das 05:00 às 23:00; *estimativa: só a internet`}
          />
        ) : null}
      </div>

      {f.mudancas.length ? (
        <section className="cartao border-amber-300 dark:border-amber-500/40">
          <h2 className="rotulo">Mudança de padrão (2 últimas semanas x 6 anteriores)</h2>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {f.mudancas.map((m) => (
              <li key={`${m.tipo}${m.isodow ?? ''}`}>{m.texto.replace(/^./, (c) => c.toUpperCase())}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-zinc-500">Quem monitora esta lotérica recebe o aviso uma vez por semana (Monitoradas).</p>
        </section>
      ) : null}

      <section className="cartao space-y-4">
        <FormFiltros>
          <Seletor
            nome="modalidade"
            rotulo="Modalidade"
            valor={modalidade}
            opcoes={[['todas', 'Todas (consolidado do dia)'], ...(['lotofacil', 'quina', 'mega-sena'] as const).map((m) => [m, NOME_MODALIDADE[m]!] as [string, string])]}
          />
          <Seletor nome="escopo" rotulo="Colocação" valor={escopo} opcoes={[['cidade', 'Cidade'], ['uf', 'Estado (UF)'], ['brasil', 'Brasil']]} />
          <Seletor nome="semanas" rotulo="Semanas" valor={String(semanas)} opcoes={[['4', '4'], ['8', '8'], ['12', '12']]} />
        </FormFiltros>
        <GradeAberturas linhas={f.grade} mostrarModalidade={modalidade === 'todas'} />
        <LegendaFaixas />
      </section>
    </div>
  );
}
