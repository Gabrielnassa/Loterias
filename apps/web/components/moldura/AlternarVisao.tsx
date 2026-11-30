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
      title={resumo ? 'Modo resumo: só os números principais. Clique para ver tudo (modo completo).' : 'Modo completo: tudo à vista. Clique para o modo resumo.'}
      className="hidden h-9 items-center rounded-md bg-zinc-200/60 p-[3px] text-[12.5px] font-medium sm:inline-flex dark:bg-zinc-800/70"
    >
      <span className={`flex h-full items-center rounded-[5px] px-2.5 transition-colors ${resumo ? 'bg-white text-zinc-900 shadow-painel dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>Resumo</span>
      <span className={`flex h-full items-center rounded-[5px] px-2.5 transition-colors ${!resumo ? 'bg-white text-zinc-900 shadow-painel dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>Completo</span>
    </button>
  );
}
