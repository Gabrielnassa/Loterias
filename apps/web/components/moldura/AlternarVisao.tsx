'use client';

import { useEffect, useState } from 'react';
import { CHAVE_VISAO } from '@/lib/modo';

/**
 * Modo resumo x analista: no resumo somem as tabelas e os blocos de detalhe (.so-analista) e ficam os
 * números principais. A escolha fica neste navegador.
 */
export function AlternarVisao() {
  const [resumo, setResumo] = useState(false);
  useEffect(() => setResumo(document.documentElement.dataset.visao === 'resumo'), []);
  const trocar = () => {
    const novo = !resumo;
    if (novo) document.documentElement.dataset.visao = 'resumo';
    else delete document.documentElement.dataset.visao;
    try {
      localStorage.setItem(CHAVE_VISAO, novo ? 'resumo' : 'analista');
    } catch {
      // só nesta página
    }
    setResumo(novo);
  };
  return (
    <button
      type="button"
      onClick={trocar}
      aria-pressed={resumo}
      title={resumo ? 'Modo resumo: só os números principais. Clique para ver tudo (modo analista).' : 'Modo analista: tudo à vista. Clique para o modo resumo.'}
      className="hidden items-center rounded-md border border-zinc-300 p-0.5 text-[11px] font-semibold uppercase tracking-wider sm:inline-flex dark:border-zinc-700"
    >
      <span className={`rounded px-2 py-1 ${resumo ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'text-zinc-500'}`}>Resumo</span>
      <span className={`rounded px-2 py-1 ${!resumo ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'text-zinc-500'}`}>Analista</span>
    </button>
  );
}
