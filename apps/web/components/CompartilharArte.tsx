'use client';

import { useState } from 'react';

/**
 * Compartilhar a arte direto do celular (Instagram, WhatsApp, Status...) pelo menu de compartilhar do
 * aparelho (Web Share API, sem login em rede social nenhuma). Onde não existe (computador), baixa o PNG.
 */
export function CompartilharArte({ url, nome, texto }: { url: string; nome: string; texto?: string }) {
  const [estado, setEstado] = useState<'pronto' | 'enviando' | 'erro'>('pronto');
  const compartilhar = async () => {
    setEstado('enviando');
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const arquivo = new File([await r.blob()], `${nome}.png`, { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.share && nav.canShare?.({ files: [arquivo] })) {
        await nav.share({ files: [arquivo], ...(texto ? { text: texto } : {}) });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(arquivo);
        a.download = arquivo.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
      setEstado('pronto');
    } catch (e) {
      // quem fecha o menu de compartilhar gera AbortError: não é erro
      setEstado(e instanceof DOMException && e.name === 'AbortError' ? 'pronto' : 'erro');
    }
  };
  return (
    <button type="button" className="botao" onClick={compartilhar} disabled={estado === 'enviando'} title="No celular abre o Instagram, o WhatsApp e os outros apps; no computador baixa a imagem">
      {estado === 'enviando' ? 'Preparando…' : estado === 'erro' ? 'Tentar de novo' : 'Compartilhar'}
    </button>
  );
}
