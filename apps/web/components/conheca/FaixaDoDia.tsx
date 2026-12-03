'use client';

import { relogioDaFalta, resumoDoDia, type ResumoDoDia } from '@radar/core';
import { useEffect, useState } from 'react';

const DIAS = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const hora = (d: Date) =>
  d.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  });
const data = (d: Date) =>
  d.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
  });

/**
 * "Hoje" da apresentação: sorteios do dia e a contagem até a próxima abertura, calculados no
 * navegador pelo calendário de referência (nada coletado; vale igual na demonstração).
 */
export function FaixaDoDia() {
  const [r, setR] = useState<ResumoDoDia | null>(null);
  useEffect(() => {
    const f = () => setR(resumoDoDia(new Date()));
    f();
    const id = window.setInterval(f, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid gap-4 rounded-2xl border border-zinc-200 bg-white/80 p-4 shadow-painel backdrop-blur sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[13px] text-zinc-500 dark:text-zinc-400">
          <span className="inline-block size-2 animate-pulso rounded-full bg-ocre-claro" aria-hidden />
          {r ? `Hoje, ${DIAS[r.diaSemana]}, ${data(new Date(`${r.dia}T12:00:00-03:00`))}` : 'Hoje'}
          {r?.especial ? <span className="font-medium text-ocre">· {r.especial}</span> : null}
        </p>
        <div className="mt-2 flex min-h-7 flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px]">
          {r && r.sorteios.length ? (
            <>
              {r.sorteios.map((s) => (
                <span key={s.modalidade} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="inline-block size-2.5 rounded-full" style={{ background: s.cor }} aria-hidden />
                  {s.nome}
                </span>
              ))}
              <span className="text-zinc-500 dark:text-zinc-400">sorteio às {hora(r.sorteios[0]!.sorteioEm)}</span>
            </>
          ) : r ? (
            <span className="text-zinc-500">Sem sorteio pelo calendário de hoje.</span>
          ) : null}
          {r?.avisos.map((a) => (
            <span key={a} className="text-zinc-500 dark:text-zinc-400">
              · {a}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-baseline gap-3 border-t border-zinc-200 pt-3 sm:border-0 sm:border-l sm:pt-0 sm:pl-8 dark:border-zinc-800">
        <div>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{r?.abertura.emAndamento ? 'Abertura acontecendo' : 'Próxima abertura'}</p>
          <p className="text-[22px] leading-tight font-semibold tabular-nums">{r ? hora(r.abertura.t0) : '--:--'}</p>
        </div>
        <div>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{r?.abertura.emAndamento ? 'desde' : 'faltam'}</p>
          <p className="text-[22px] leading-tight font-semibold text-sky-700 tabular-nums dark:text-sky-300">{r ? relogioDaFalta(Math.abs(r.abertura.faltaS)) : '--:--:--'}</p>
        </div>
      </div>
    </div>
  );
}
