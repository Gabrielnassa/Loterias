'use client';

import { Maximize2, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

/** Envolve um gráfico com o botão "Ampliar": abre por cima da tela inteira; Esc ou "Fechar" volta. */
export function Ampliavel({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', tecla);
      document.body.style.overflow = antes;
    };
  }, [aberto]);
  return (
    <div className="relative">
      <button type="button" onClick={() => setAberto(true)} className="botao absolute right-0 top-0 z-[1] h-8 px-2.5 text-[13px]" aria-label={`Ampliar: ${titulo}`}>
        <Maximize2 aria-hidden className="size-3.5" /> Ampliar
      </button>
      {children}
      {aberto ? (
        <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-50 flex flex-col bg-zinc-950/60 p-3 backdrop-blur-sm sm:p-6" onClick={() => setAberto(false)}>
          <div className="cartao flex min-h-0 flex-1 flex-col overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold">{titulo}</h2>
              <button type="button" onClick={() => setAberto(false)} className="botao h-8 px-2.5 text-[13px]" autoFocus>
                <X aria-hidden className="size-3.5" /> Fechar
              </button>
            </div>
            <div className="min-h-0 flex-1 [&_svg]:h-auto [&_svg]:w-full">{children}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
