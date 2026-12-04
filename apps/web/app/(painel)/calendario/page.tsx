import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { fonteDeDados } from '@/lib/fonte-dados';
import { DIAS_SEMANA, fmtDataCurta, fmtHora, NOME_MODALIDADE } from '@/lib/formato';
import { calendarioDoMes, diaSP, feriadoSemSorteio, MODALIDADES, proximosSorteios, resumoDoMes, sorteiosDoDia, sorteiosNumerados } from '@radar/core';
import { CompartilharArte } from '@/components/CompartilharArte';
import { Kpi } from '@/components/Kpi';
import { textoSobreCor } from '@/lib/cor';
import { referenciasConcursos } from '@/lib/calendario';
import { MarcaLoteria } from '@/components/MarcaLoteria';
import { TituloCartao } from '@/components/TituloCartao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Calendário de sorteios' };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const LETRA_DIA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const diaDaSemana = (dia: string) => DIAS_SEMANA[(new Date(`${dia}T15:00:00Z`).getUTCDay() + 6) % 7]!;

export default async function Calendario({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const hoje = diaSP(fonte.agora());
  const refs = await referenciasConcursos(fonte);
  const semana = proximosSorteios(hoje, 7, refs);
  const [anoH, mesH] = hoje.split('-').map(Number) as [number, number];
  const m = /^(\d{4})-(\d{2})$/.exec(sp.mes ?? '');
  const ano = m ? Number(m[1]) : anoH;
  const mes = m ? Number(m[2]) : mesH;
  const dias = calendarioDoMes(ano, mes);
  const resumo = resumoDoMes(ano, mes, hoje, refs);
  const vazios = dias[0]!.diaSemana - 1;
  const mesStr = (a: number, x: number) => `${x < 1 ? a - 1 : x > 12 ? a + 1 : a}-${String(((x + 11) % 12) + 1).padStart(2, '0')}`;
  const proxEspecial = resumo.especiais.find((e) => e.dia >= hoje) ?? null;
  const hojeNoMes = semana[0]!.sorteios;
  const tiposEspeciais = [...new Set(resumo.especiais.map((e) => `${NOME_MODALIDADE[e.modalidade]}${e.destaque === 'Mega da Virada' ? ' (Virada)' : ` final ${e.destaque.match(/final (\d)/)?.[1] ?? ''}`}`))];
  return (
    <div className="space-y-4">
      <CabecalhoPagina
        titulo="Calendário de sorteios"
        acoes={
          <>
            <div className="flex items-center gap-2">
              <Link className="botao" href={`/calendario?mes=${mesStr(ano, mes - 1)}`} aria-label="Mês anterior">
                ‹
              </Link>
              <span className="w-36 text-center font-medium capitalize">
                {MESES[mes - 1]} {ano}
              </span>
              <Link className="botao" href={`/calendario?mes=${mesStr(ano, mes + 1)}`} aria-label="Próximo mês">
                ›
              </Link>
              <a className="botao" href={`/api/calendario?mes=${ano}-${String(mes).padStart(2, '0')}`}>
                JSON
              </a>
            </div>
          </>
        }
      >
        Sorteios a partir das 21h (domingo, 11h); bolões do concurso seguinte abrem 45 min depois. Feriados, especiais e a Virada seguem o cronograma da CAIXA.
      </CabecalhoPagina>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi rotulo="Sorteios no mês" valor={resumo.sorteios} detalhe={`${resumo.diasComSorteio} dias com sorteio`} />
        <Kpi rotulo="Concursos especiais" valor={resumo.especiais.length} detalhe={tiposEspeciais.join(' · ') || 'nenhum neste mês'} />
        <Kpi
          rotulo="Próximo especial"
          valor={proxEspecial ? `${NOME_MODALIDADE[proxEspecial.modalidade]} ${proxEspecial.numero ?? ''}` : '—'}
          detalhe={proxEspecial ? `${diaDaSemana(proxEspecial.dia).toLowerCase()} ${fmtDataCurta(proxEspecial.dia)} · ${proxEspecial.destaque}` : 'sem especial até o fim do mês'}
          destaque={Boolean(proxEspecial)}
        />
        <Kpi rotulo="Sorteios hoje" valor={hojeNoMes.length} detalhe={hojeNoMes.length ? hojeNoMes.map((s) => NOME_MODALIDADE[s.modalidade]).join(' · ') : 'sem sorteio hoje'} />
      </div>

      <section className="cartao">
        <TituloCartao
          icone="calendario"
          tom="violeta"
          titulo="Próximos 7 dias"
          subtitulo="Número do concurso projetado pelo cronograma; especiais em destaque"
          acao={
            <span className="flex gap-2">
              <CompartilharArte url="/api/artes/semana?x=1" nome="sorteios-da-semana" />
              <a className="botao" href="/api/artes/semana?baixar=1">
                Salvar como imagem
              </a>
            </span>
          }
        />
        <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
          {semana.map((d) => {
            const ehHoje = d.dia === hoje;
            return (
              <li key={d.dia} className={`flex flex-col overflow-hidden rounded-lg border ${ehHoje ? 'border-sky-600/60 dark:border-sky-400/50' : 'border-zinc-200 dark:border-zinc-800'}`}>
                <div className={`flex items-baseline justify-between gap-2 px-3 py-2 ${ehHoje ? 'bg-sky-50 dark:bg-sky-400/10' : 'bg-zinc-50 dark:bg-zinc-800/50'}`}>
                  <span className="text-[13.5px] font-semibold">
                    {diaDaSemana(d.dia)} <span className="tabular font-normal text-zinc-500">{fmtDataCurta(d.dia)}</span>
                  </span>
                  {ehHoje ? <span className="text-[11.5px] font-semibold text-sky-700 dark:text-sky-300">hoje</span> : d.sorteios[0] ? <span className="text-[11.5px] text-zinc-500">{fmtHora(d.sorteios[0].sorteioEm).slice(0, 2)}h</span> : null}
                </div>
                {d.sorteios.length ? (
                  <ul className="flex-1 space-y-1.5 p-2.5">
                    {d.sorteios.map((s) => (
                      <li key={s.modalidade} className="flex items-start gap-2">
                        <MarcaLoteria modalidade={s.modalidade} tamanho={22} />
                        <span className="min-w-0 text-[13px] leading-tight">
                          <span className={`block truncate ${s.destaque ? 'font-semibold' : 'font-medium'}`}>{NOME_MODALIDADE[s.modalidade]}</span>
                          <span className="tabular block text-[11.5px] text-zinc-500">
                            {s.numero ? `conc. ${s.numero.toLocaleString('pt-BR')}` : ''}
                            </span>
                          {s.destaque ? <span className="mt-0.5 block w-fit rounded bg-amber-100 px-1 text-[11px] text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{s.especial ?? s.destaque.replace(' (prêmio reforçado)', '')}</span> : null}
                        </span>
                      </li>
                    ))}
                    {sorteiosDoDia(d.dia).federal ? <LinhaFederal hora={sorteiosDoDia(d.dia).federal!} /> : null}
                  </ul>
                ) : (
                  <p className="flex-1 p-2.5 text-[13px] text-zinc-500">{feriadoSemSorteio(d.dia) ? `Feriado (${feriadoSemSorteio(d.dia)}): sem sorteio` : 'Sem sorteio'}</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="cartao">
        <TituloCartao icone="grade" tom="azul" titulo="Quando cada loteria sorteia" subtitulo="Dias da semana (horário de Brasília) e o próximo concurso a partir de hoje" />
        <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {resumo.loterias.map((l) => {
            const mod = MODALIDADES[l.modalidade];
            return (
              <li key={l.modalidade} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-zinc-100 pb-2.5 last:border-0 dark:border-zinc-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-medium">
                    <MarcaLoteria modalidade={l.modalidade} tamanho={24} />
                    {mod.nome}
                  </div>
                  <div className="pl-8 text-xs text-zinc-500">
                    {l.proximo ? (
                      <>
                        próximo: <span className="font-medium text-zinc-700 tabular-nums dark:text-zinc-300">{l.proximo.numero ?? '—'}</span> ·{' '}
                        {l.proximo.dia === hoje ? 'hoje' : `${diaDaSemana(l.proximo.dia).toLowerCase()} ${fmtDataCurta(l.proximo.dia)}`}
                        {l.proximo.destaque ? <span className="ml-1 text-amber-800 dark:text-amber-300">· {l.proximo.destaque.replace(' (prêmio reforçado)', ', prêmio reforçado')}</span> : null}
                      </>
                    ) : (
                      'sem sorteio nos próximos 60 dias'
                    )}
                  </div>
                </div>
                <span className="flex shrink-0 gap-0.5 sm:gap-1" aria-label={`Sorteia: ${l.diasSemana.map((d) => DIAS_SEMANA[d - 1]).join(', ')}`}>
                  {LETRA_DIA.map((letra, i) => {
                    const sorteia = l.diasSemana.includes(i + 1);
                    return (
                      <span
                        key={i}
                        aria-hidden
                        className={`grid size-5 place-items-center rounded text-[10.5px] font-semibold sm:size-6 sm:text-[11px] ${sorteia ? '' : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'}`}
                        style={sorteia ? { background: mod.cor, color: textoSobreCor(mod.cor) } : undefined}
                      >
                        {letra}
                      </span>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold capitalize">
          {MESES[mes - 1]} {ano}
        </h2>
        <div className="grid grid-cols-7 gap-1 text-xs">
          {DIAS_SEMANA.map((d) => (
            <div key={d} className="rotulo px-1">
              {d}
            </div>
          ))}
          {Array.from({ length: vazios }, (_, i) => (
            <div key={`v${i}`} />
          ))}
          {dias.map((d) => {
            const feriado = feriadoSemSorteio(d.dia);
            return (
              <div key={d.dia} className={`cartao min-h-14 space-y-1 p-1.5 md:min-h-24 ${d.dia === hoje ? 'border-sky-600/50 ring-1 ring-sky-600/30 dark:border-sky-400/50' : ''} ${feriado ? 'bg-zinc-50 dark:bg-zinc-900/60' : ''}`}>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-semibold">{Number(d.dia.slice(8))}</span>
                  {feriado ? <span className="truncate text-[10.5px] text-zinc-500 max-md:sr-only">feriado</span> : null}
                </div>
                {/* no celular a célula é estreita: só as bolinhas (a cor de cada loteria está na lista acima); especial = bolinha com anel */}
                <div className="flex flex-wrap gap-1 md:block md:space-y-1">
                  {sorteiosNumerados(d.dia, refs).map((s) => (
                    <div key={s.modalidade} className="flex items-start gap-1" title={`${NOME_MODALIDADE[s.modalidade]} ${s.numero ?? ''} · sorteio ${fmtHora(s.sorteioEm).slice(0, 5)} · bolões abrem ${fmtHora(s.aberturaEm).slice(0, 5)}${s.destaque ? ` · ${s.destaque}` : ''}`}>
                      <span
                        className={`inline-block size-2 shrink-0 rounded-full md:mt-[5px] ${s.destaque ? 'max-md:ring-2 max-md:ring-amber-500 max-md:ring-offset-1 max-md:ring-offset-white dark:max-md:ring-offset-zinc-900' : ''}`}
                        style={{ background: MODALIDADES[s.modalidade].cor }}
                      />
                      <span className={`min-w-0 leading-snug break-words max-md:sr-only ${s.destaque ? 'font-semibold' : ''}`}>
                        {s.especial ?? NOME_MODALIDADE[s.modalidade]}
                        {s.destaque ? ` ${s.numero ?? ''}` : ''}
                      </span>
                    </div>
                  ))}
                  {d.federal ? (
                    <div className="flex items-start gap-1" title={`Loteria Federal · sorteio ${d.federal} · sem bolão no Marketplace`}>
                      <span className="inline-block size-2 shrink-0 rounded-full border border-zinc-400 md:mt-[5px]" />
                      <span className="min-w-0 leading-snug text-zinc-500 max-md:sr-only">Federal</span>
                    </div>
                  ) : null}
                </div>
                {d.avisos
                  .filter((a) => !a.startsWith('Feriado'))
                  .map((a) => (
                    <div key={a} className="text-amber-700 max-md:sr-only dark:text-amber-400">
                      {a}
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </section>

      {resumo.avisos.length ? (
        <section className="cartao space-y-2">
          <h2 className="font-semibold">Avisos do mês</h2>
          <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
            {resumo.avisos.map((a) => (
              <li key={`${a.dia}${a.texto}`} className="flex gap-3 py-1.5">
                <span className="w-24 shrink-0 font-medium tabular-nums">
                  {fmtDataCurta(a.dia)} <span className="font-normal text-zinc-500">{diaDaSemana(a.dia).toLowerCase()}</span>
                </span>
                <span>{a.texto}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-xs text-zinc-500">
        Número do concurso projetado pelos dias de sorteio a partir do último concurso conhecido; concursos extras da CAIXA podem deslocar. Prêmio reforçado pelas regras da CAIXA: Mega-Sena de final 0 ou 5,
        Lotofácil de final 0 e Quina de final 5. As apostas das loterias encerram 1 h antes do sorteio; o cronograma mensal da CAIXA é a referência final.
      </p>
    </div>
  );
}

/** A Federal no calendário: sem a marca colorida (não tem bolão no Marketplace), só a sigla em traço. */
function LinhaFederal({ hora }: { hora: string }) {
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-md border border-zinc-300 text-[9.5px] font-semibold text-zinc-500 dark:border-zinc-600">
        FD
      </span>
      <span className="min-w-0 text-[13px] leading-tight">
        <span className="block truncate font-medium">Federal</span>
        <span className="block text-[11.5px] text-zinc-500">sorteio {hora} · sem bolão</span>
      </span>
    </li>
  );
}
