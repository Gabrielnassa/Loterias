import type { ReactNode } from 'react';

/** Indicador do painel: rótulo de instrumento, número no visor (fonte mono) e detalhe. */
export function Kpi({ rotulo, valor, detalhe, destaque = false }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; destaque?: boolean }) {
  return (
    <div className={`cartao relative min-w-0 overflow-hidden ${destaque ? 'border-sky-600/40 dark:border-[#b8ef3d]/30' : ''}`}>
      <span aria-hidden className={`absolute left-0 top-4 h-5 w-[3px] rounded-r ${destaque ? 'bg-sky-600 dark:bg-[#b8ef3d]' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
      <div className="rotulo">{rotulo}</div>
      <div className="visor mt-1.5 truncate text-[21px] font-semibold leading-tight">{valor}</div>
      {detalhe ? <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{detalhe}</div> : null}
    </div>
  );
}
