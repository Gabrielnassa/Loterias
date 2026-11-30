import Link from 'next/link';
import { fonteDeDados } from '@/lib/fonte-dados';
import { DIAS_SEMANA, fmtDataCurta, fmtHora, NOME_MODALIDADE } from '@/lib/formato';
import { calendarioDoMes, diaSP, MODALIDADES, proximosSorteios, sorteiosNumerados } from '@radar/core';
import { CompartilharArte } from '@/components/CompartilharArte';
import { referenciasConcursos } from '@/lib/calendario';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Calendário de sorteios' };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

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
  const vazios = dias[0]!.diaSemana - 1;
  const mesStr = (a: number, x: number) => `${x < 1 ? a - 1 : x > 12 ? a + 1 : a}-${String(((x + 11) % 12) + 1).padStart(2, '0')}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Calendário de sorteios</h1>
          <p className="text-sm text-zinc-500">Sorteios a partir das 21h (domingo, 11h); bolões do concurso seguinte abrem 45 min depois. Referência: confira feriados e especiais no calendário oficial.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link className="botao" href={`/calendario?mes=${mesStr(ano, mes - 1)}`}>‹</Link>
          <span className="w-36 text-center font-medium capitalize">{MESES[mes - 1]} {ano}</span>
          <Link className="botao" href={`/calendario?mes=${mesStr(ano, mes + 1)}`}>›</Link>
          <a className="botao" href={`/api/calendario?mes=${ano}-${String(mes).padStart(2, '0')}`}>JSON</a>
        </div>
      </div>
      <section className="cartao space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Próximos 7 dias</h2>
          <span className="flex gap-2">
            <CompartilharArte url="/api/artes/semana?x=1" nome="sorteios-da-semana" />
            <a className="botao" href="/api/artes/semana?baixar=1">
              Salvar como imagem
            </a>
          </span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {semana.map((d) => (
            <li key={d.dia} className="rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800">
              <div className="font-semibold">
                {DIAS_SEMANA[new Date(`${d.dia}T15:00:00Z`).getUTCDay() === 0 ? 6 : new Date(`${d.dia}T15:00:00Z`).getUTCDay() - 1]} {fmtDataCurta(d.dia)}
                {d.dia === hoje ? <span className="ml-1 text-xs text-zinc-500">hoje</span> : null}
              </div>
              {d.sorteios.length ? (
                d.sorteios.map((s) => (
                  <div key={s.modalidade} className={`flex items-center gap-1.5 ${s.destaque ? 'font-semibold' : ''}`}>
                    <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: MODALIDADES[s.modalidade].cor }} />
                    {NOME_MODALIDADE[s.modalidade]} {s.numero ?? ''}
                    {s.destaque ? <span className="rounded bg-amber-100 px-1 text-[11px] text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{s.destaque}</span> : null}
                  </div>
                ))
              ) : (
                <div className="text-zinc-500">sem sorteio</div>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-zinc-500">
          Número do concurso projetado pela tabela de dias a partir do último concurso conhecido (feriados podem deslocar). Mega-Sena de final 0 ou 5 tem prêmio reforçado.
        </p>
      </section>
      <div className="grid grid-cols-7 gap-1 text-xs">
        {DIAS_SEMANA.map((d) => <div key={d} className="rotulo px-1">{d}</div>)}
        {Array.from({ length: vazios }, (_, i) => <div key={`v${i}`} />)}
        {dias.map((d) => (
          <div key={d.dia} className={`cartao min-h-24 space-y-1 p-1.5 ${d.dia === hoje ? 'border-sky-600/50 ring-1 ring-sky-600/30 dark:border-sky-400/50' : ''}`}>
            <div className="font-semibold">{Number(d.dia.slice(8))}</div>
            {sorteiosNumerados(d.dia, refs).map((s) => (
              <div key={s.modalidade} className="flex items-center gap-1" title={`${NOME_MODALIDADE[s.modalidade]} ${s.numero ?? ''} · sorteio ${fmtHora(s.sorteioEm).slice(0, 5)} · bolões abrem ${fmtHora(s.aberturaEm).slice(0, 5)}${s.destaque ? ` · ${s.destaque}` : ''}`}>
                <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: MODALIDADES[s.modalidade].cor }} />
                <span className={s.destaque ? 'font-semibold' : ''}>
                  {s.especial ?? NOME_MODALIDADE[s.modalidade]}
                  {s.destaque && !s.especial ? ` ${s.numero}` : ''}
                </span>
              </div>
            ))}
            {d.avisos.map((a) => <div key={a} className="text-amber-700 dark:text-amber-400">{a}</div>)}
          </div>
        ))}
      </div>
    </div>
  );
}
