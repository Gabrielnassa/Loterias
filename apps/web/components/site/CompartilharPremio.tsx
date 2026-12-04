'use client';

import { useEffect, useState } from 'react';

/**
 * Compartilhar um prêmio: WhatsApp (a pessoa escolhe o contato), copiar o link e, no celular, a folha de
 * compartilhar do aparelho. O link pode vir só com o caminho (sem RADAR_SITE_URL): o navegador completa.
 */
export function CompartilharPremio({ url, texto, titulo }: { url: string; texto: string; titulo: string }) {
  const [link, setLink] = useState(url);
  const [copiado, setCopiado] = useState(false);
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);
  useEffect(() => {
    if (url.startsWith('/')) setLink(`${window.location.origin}${url}`);
    setPodeCompartilhar(typeof navigator.share === 'function');
  }, [url]);
  const mensagem = `${texto} ${link}`;
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copie o link:', link);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <a className="site-botao" href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noopener noreferrer">
        Enviar no WhatsApp
      </a>
      <button type="button" className="site-botao-linha" onClick={copiar}>
        {copiado ? 'Link copiado' : 'Copiar link'}
      </button>
      {podeCompartilhar ? (
        <button type="button" className="site-botao-linha" onClick={() => navigator.share({ title: titulo, text: texto, url: link }).catch(() => {})}>
          Mais opções
        </button>
      ) : null}
    </div>
  );
}
