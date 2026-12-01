'use client';

import { useState } from 'react';

/** Compartilhar um texto pronto: WhatsApp (wa.me, a pessoa escolhe o contato), copiar e imprimir a página. */
export function CompartilharTexto({ texto, imprimir = true }: { texto: string; imprimir?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copie o texto:', texto);
    }
  };
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <a className="botao" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">
        Enviar no WhatsApp
      </a>
      <button type="button" className="botao" onClick={copiar}>
        {copiado ? 'Copiado' : 'Copiar'}
      </button>
      {imprimir ? (
        <button type="button" className="botao" onClick={() => window.print()}>
          Imprimir
        </button>
      ) : null}
    </div>
  );
}
