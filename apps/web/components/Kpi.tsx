import type { ReactNode } from 'react';

/**
 * Indicador do painel: rótulo, número grande (tabular) e detalhe. Vários lado a lado viram UMA faixa com linhas
 * finas entre eles (`.kpi` em globals.css), não um cartão por número. `destaque` marca o principal da tela só pelo
 * rótulo em tinta (sem cor, ponto ou borda).
 */
export function Kpi({ rotulo, valor, detalhe, destaque = false }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; destaque?: boolean }) {
  return (
    <div className="kpi">
      <div className={`rotulo ${destaque ? 'text-zinc-900 dark:text-zinc-100' : ''}`}>{rotulo}</div>
      <div className="visor mt-1.5 truncate text-[22px] font-semibold leading-tight text-zinc-900 dark:text-zinc-50">{valor}</div>
      {detalhe ? <div className="mt-1 text-[12.5px] leading-snug text-zinc-500 dark:text-zinc-400">{detalhe}</div> : null}
    </div>
  );
}
