'use client';

import { useEffect, useState } from 'react';
import { lerTamanhoLetra, NOME_TAMANHO_LETRA, proximoTamanhoLetra, type TamanhoLetra } from '@radar/core';
import { CHAVE_LETRA } from '@/lib/modo';

/** "A+": letra normal → grande → maior → normal. A escolha fica neste navegador. */
export function AlternarLetra({ className = '' }: { className?: string }) {
  const [t, setT] = useState<TamanhoLetra>('normal');
  useEffect(() => setT(lerTamanhoLetra(document.documentElement.dataset.letra)), []);
  const trocar = () => {
    const novo = proximoTamanhoLetra(t);
    if (novo === 'normal') delete document.documentElement.dataset.letra;
    else document.documentElement.dataset.letra = novo;
    try {
      localStorage.setItem(CHAVE_LETRA, novo);
    } catch {
      // só nesta página
    }
    setT(novo);
  };
  return (
    <button
      type="button"
      onClick={trocar}
      title={`${NOME_TAMANHO_LETRA[t]}. Clique para ${NOME_TAMANHO_LETRA[proximoTamanhoLetra(t)].toLowerCase()}.`}
      aria-label={`Tamanho da letra: ${NOME_TAMANHO_LETRA[t].toLowerCase()}`}
      className={`inline-flex size-9 items-center justify-center rounded-md text-[13px] font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white ${className}`}
    >
      A<span className="text-[10px] font-medium">{t === 'normal' ? '+' : t === 'grande' ? '++' : '−'}</span>
    </button>
  );
}
