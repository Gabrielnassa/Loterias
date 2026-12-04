import Link from 'next/link';
import type { MesAbriuRapido } from '@radar/core';
import { DIAS_SEMANA, fmtAtraso, fmtMoeda } from '@/lib/formato';
import { TituloCartao } from './TituloCartao';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

/** Cor de cada velocidade (fundo, borda e texto); a mesma na legenda. */
const TOM = {
  rapido: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200',
  medio: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200',
  lento: 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-200',
} as const;
const AMOSTRA = { rapido: 'bg-emerald-400', medio: 'bg-amber-400', lento: 'bg-rose-400' } as const;
const NOME = { rapido: 'rápido', medio: 'médio', lento: 'lento' } as const;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * "Abriu rápido?" em forma de calendário do mês: cada dia com a hora do 1º bolão da loja, na cor da velocidade,
 * a página na UF e a marca de dia com sobra. Setas para os meses vizinhos (`hrefMes`).
 */
export function CalendarioAbriuRapido({ m, hoje, hrefMes, aviso }: { m: MesAbriuRapido; hoje: string; hrefMes: (mes: string) => string; aviso?: React.ReactNode }) {
  const r = m.resumo;
  const vazio = (m.dias[0]?.isodow ?? 1) - 1;
  return (
    <section className="cartao">
      <TituloCartao
        icone="cronometro"
        tom="verde"
        titulo="Abriu rápido?"
        subtitulo="Hora do 1º bolão da sua loja em cada abertura: rápido até 1 min depois da abertura, médio até 2 min, lento depois"
        acao={
          <nav className="flex items-center gap-1" aria-label="Mês">
            <Link href={hrefMes(m.anterior)} className="botao h-8 px-2.5" aria-label={`Mês anterior: ${nomeMes(m.anterior)}`}>
              ‹
            </Link>
            <span className="min-w-[9.5rem] text-center text-[13.5px] font-semibold">{nomeMes(m.mes)}</span>
            {m.proximo ? (
              <Link href={hrefMes(m.proximo)} className="botao h-8 px-2.5" aria-label={`Mês seguinte: ${nomeMes(m.proximo)}`}>
                ›
              </Link>
            ) : (
              <span className="botao pointer-events-none h-8 px-2.5 opacity-40" aria-hidden>
                ›
              </span>
            )}
          </nav>
        }
      />
      {aviso ? <div className="mb-3">{aviso}</div> : null}
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-zinc-600 dark:text-zinc-400">
        {(['rapido', 'medio', 'lento'] as const).map((v) => (
          <span key={v} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${AMOSTRA[v]}`} />
            {NOME[v]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-zinc-300 dark:bg-zinc-600" />
          não abriu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-rose-500" />
          dia com sobra
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {DIAS_SEMANA.map((x) => (
          <div key={x} className="pb-1 text-center text-[11.5px] font-medium text-zinc-500">
            {x}
          </div>
        ))}
        {Array.from({ length: vazio }, (_, i) => (
          <div key={`v${i}`} />
        ))}
        {m.dias.map((c) => {
          const n = Number(c.dia.slice(8));
          const ehHoje = c.dia === hoje;
          const sobra = (c.sobra ?? 0) > 0;
          const anel = ehHoje ? 'ring-2 ring-sky-500/70 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900' : '';
          const topo = (
            <span className="flex items-center justify-between gap-1 text-[11.5px] leading-none">
              <span className="tabular">{n}</span>
              {sobra ? <span className="size-2 shrink-0 rounded-full bg-rose-500" title={`sobra de ${fmtMoeda(c.sobra!)}`} /> : null}
            </span>
          );
          if (c.participou && c.velocidade)
            return (
              <Link
                key={c.dia}
                href={`/aberturas/${c.aberturaId}`}
                title={`${c.hora} · ${fmtAtraso(c.atrasoS)} depois da abertura · ${c.posUf}º na UF (pág. ${c.paginaUf})${sobra ? ` · sobra de ${fmtMoeda(c.sobra!)}` : ''}`}
                className={`flex min-h-[58px] flex-col justify-between rounded-lg border p-1.5 transition-colors hover:brightness-[0.97] sm:min-h-[76px] sm:p-2 ${TOM[c.velocidade]} ${anel}`}
              >
                {topo}
                <span className="tabular text-[12.5px] font-semibold leading-tight sm:text-[15px]">{c.hora!.slice(0, 5)}</span>
                <span className="hidden text-[11.5px] leading-tight opacity-80 sm:block">
                  {NOME[c.velocidade]} · pág. {c.paginaUf}
                </span>
              </Link>
            );
          return (
            <div
              key={c.dia}
              className={`flex min-h-[58px] flex-col justify-between rounded-lg border p-1.5 sm:min-h-[76px] sm:p-2 ${
                c.houveAbertura ? 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800/60' : 'border-dashed border-zinc-200 text-zinc-400 dark:border-zinc-800'
              } ${c.futuro ? 'opacity-50' : ''} ${anel}`}
            >
              {topo}
              <span className="text-[11.5px] leading-tight">{c.futuro ? '' : c.houveAbertura ? 'não abriu' : ehHoje ? 'hoje' : 'sem abertura'}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[13.5px] text-zinc-700 dark:text-zinc-300">
        <strong className="font-semibold">Neste mês:</strong> {plural(r.rapidos, 'dia rápido', 'dias rápidos')} · {plural(r.medios, 'médio', 'médios')} · {plural(r.lentos, 'lento', 'lentos')} ·{' '}
        {plural(r.comSobra, 'dia com sobra', 'dias com sobra')}
        {r.diasComAbertura ? ` · entrou em ${r.diasQueAbriu} de ${plural(r.diasComAbertura, 'dia com abertura', 'dias com abertura')}` : ''}
      </p>
      <p className="mt-1 text-xs text-zinc-500">
        Vale a loteria em que o 1º bolão entrou mais cedo no dia; só conta quem entrou até 30 min depois da abertura. A sobra aparece depois que os bolões encerram.
      </p>
    </section>
  );
}
