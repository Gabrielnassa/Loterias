import type { ReactNode } from 'react';

/** Indicador do painel: rótulo, número grande (tabular) e detalhe. `destaque` marca o principal da tela. */
export function Kpi({ rotulo, valor, detalhe, destaque = false }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; destaque?: boolean }) {
  return (
    <div className={`cartao min-w-0 ${destaque ? 'border-sky-600/35 ring-1 ring-sky-600/10 dark:border-sky-400/30 dark:ring-sky-400/10' : ''}`}>
      <div className="rotulo flex items-center gap-1.5">
        {destaque ? <span aria-hidden className="size-1.5 rounded-full bg-sky-600 dark:bg-sky-400" /> : null}
        {rotulo}
      </div>
      <div className="visor mt-2 truncate text-[23px] font-semibold leading-none text-zinc-900 dark:text-zinc-50">{valor}</div>
      {detalhe ? <div className="mt-2 text-[12.5px] leading-snug text-zinc-500 dark:text-zinc-400">{detalhe}</div> : null}
    </div>
  );
}
