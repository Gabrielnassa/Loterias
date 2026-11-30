'use client';

import { useEffect, useState } from 'react';
import { CHAVE_MODO, type Modo } from '@/lib/modo';
import { Icone } from './icones';

/** Botão claro/escuro: guarda a escolha neste navegador (html[data-modo]). */
export function AlternarModo({ className = '' }: { className?: string }) {
  const [modo, setModo] = useState<Modo | null>(null);
  useEffect(() => {
    setModo(document.documentElement.dataset.modo === 'escuro' ? 'escuro' : 'claro');
  }, []);
  const trocar = () => {
    const novo: Modo = modo === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.modo = novo;
    try {
      localStorage.setItem(CHAVE_MODO, novo);
    } catch {
      // sem localStorage: vale só nesta página
    }
    setModo(novo);
  };
  const rotulo = modo === 'escuro' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro';
  return (
    <button type="button" onClick={trocar} title={rotulo} aria-label={rotulo} className={`inline-flex size-8 items-center justify-center rounded-md transition-colors ${className}`}>
      <Icone nome={modo === 'escuro' ? 'sol' : 'lua'} className="size-[17px]" />
    </button>
  );
}
