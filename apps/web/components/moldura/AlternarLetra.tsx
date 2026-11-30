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
      className={`inline-flex h-8 items-center rounded-md border border-zinc-300 px-2 text-xs font-bold dark:border-zinc-700 ${className}`}
    >
      A<span className="text-[10px]">{t === 'normal' ? '+' : t === 'grande' ? '++' : '−'}</span>
    </button>
  );
}
