'use client';

import { useState } from 'react';
import { Grafico, type SerieGrafico } from './Grafico';

/**
 * Um gráfico só com várias linhas que a pessoa liga e desliga (as séries precisam ter a mesma unidade).
 * As desligadas por padrão vêm em `desligadas`.
 */
export function GraficoComLinhas({ titulo, rotulos, series, desligadas = [] }: { titulo: string; rotulos: string[]; series: SerieGrafico[]; desligadas?: string[] }) {
  const [fora, setFora] = useState<Set<string>>(() => new Set(desligadas));
  const visiveis = series.filter((s) => !fora.has(s.nome));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rotulo mr-1">{titulo}</span>
        {series.map((s) => {
          const ligada = !fora.has(s.nome);
          return (
            <button
              key={s.nome}
              type="button"
              aria-pressed={ligada}
              onClick={() =>
                setFora((f) => {
                  const n = new Set(f);
                  if (n.has(s.nome)) n.delete(s.nome);
                  else if (visiveis.length > 1) n.add(s.nome);
                  return n;
                })
              }
              className={`selo cursor-pointer transition-opacity ${ligada ? '' : 'opacity-45'}`}
            >
              <span aria-hidden className={`inline-block size-2 rounded-full bg-current ${s.cor}`} />
              <span className="text-zinc-700 dark:text-zinc-200">{s.nome}</span>
            </button>
          );
        })}
      </div>
      <Grafico rotulos={rotulos} series={visiveis} />
    </div>
  );
}
