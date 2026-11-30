'use client';

/** Abre a impressão do navegador (dá para escolher "Salvar como PDF"). */
export function BotaoImprimir({ rotulo = 'Imprimir / salvar PDF' }: { rotulo?: string }) {
  return (
    <button type="button" className="botao" onClick={() => window.print()}>
      {rotulo}
    </button>
  );
}
