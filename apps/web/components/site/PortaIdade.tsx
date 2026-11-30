'use client';

import { useEffect, useState } from 'react';

/**
 * Confirmação de maioridade na entrada do site da lotérica (apostas são proibidas para menores de 18 anos,
 * Lei 13.756/2018). Quem responde é o visitante; a resposta fica neste navegador.
 */
export function PortaIdade({ slug, nome }: { slug: string; nome: string }) {
  const chave = `radar-18-${slug}`;
  const [estado, setEstado] = useState<'carregando' | 'perguntar' | 'ok' | 'menor'>('carregando');
  useEffect(() => {
    try {
      setEstado(localStorage.getItem(chave) === 'sim' ? 'ok' : 'perguntar');
    } catch {
      setEstado('perguntar');
    }
  }, [chave]);
  if (estado === 'ok' || estado === 'carregando') return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="porta-idade">
      <div className="site-cartao w-full max-w-sm space-y-4 p-6 text-center">
        {estado === 'perguntar' ? (
          <>
            <p className="text-4xl font-semibold tracking-tight" aria-hidden>
              18+
            </p>
            <h2 id="porta-idade" className="text-lg font-semibold">
              Você tem 18 anos ou mais?
            </h2>
            <p className="site-suave text-sm">O site da {nome} mostra bolões das Loterias CAIXA, que só podem ser comprados por maiores de idade.</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                className="site-botao"
                onClick={() => {
                  try {
                    localStorage.setItem(chave, 'sim');
                  } catch {
                    // vale só nesta visita
                  }
                  setEstado('ok');
                }}
              >
                Sim, tenho 18 ou mais
              </button>
              <button type="button" className="site-botao-linha" onClick={() => setEstado('menor')}>
                Não
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="porta-idade" className="text-lg font-semibold">
              Conteúdo para maiores de 18 anos
            </h2>
            <p className="site-suave text-sm">Volte quando tiver 18 anos. Jogue com responsabilidade.</p>
          </>
        )}
      </div>
    </div>
  );
}
