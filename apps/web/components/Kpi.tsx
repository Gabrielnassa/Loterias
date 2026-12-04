import type { ReactNode } from 'react';

/**
 * Indicador do painel: rótulo, número grande (tabular) e detalhe. Vários lado a lado viram UMA faixa com linhas
 * finas entre eles (`.kpi` em globals.css), não um cartão por número. `destaque` marca o principal da tela só pelo
 * rótulo em tinta (sem cor, ponto ou borda). Número longo (mais de 11 letras) diminui quando a célula fica estreita
 * (celular, 6 por linha) em vez de sair cortado; `completo` = valor por extenso no `title` quando o visível é abreviado;
 * `negativo` pinta o número de vermelho (prejuízo). Zero e positivo ficam em tinta: verde não é enfeite.
 */
export function Kpi({ rotulo, valor, detalhe, destaque = false, completo, negativo = false }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; destaque?: boolean; completo?: string; negativo?: boolean }) {
  const texto = typeof valor === 'string' ? valor : undefined;
  return (
    <div className="kpi">
      <div className={`rotulo ${destaque ? 'text-zinc-900 dark:text-zinc-100' : ''}`}>{rotulo}</div>
      <div
        className={`kpi-valor visor mt-1.5 truncate font-semibold leading-tight ${negativo ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-900 dark:text-zinc-50'}`}
        data-longo={texto && texto.length > 11 ? '' : undefined}
        title={completo ?? texto}
      >
        {valor}
      </div>
      {detalhe ? <div className="mt-1 text-[12.5px] leading-snug text-zinc-500 dark:text-zinc-400">{detalhe}</div> : null}
    </div>
  );
}
