'use client';

import { useEffect, useState } from 'react';

type Janela = Window & { fbq?: ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[][]; loaded?: boolean; version?: string; push?: unknown }; _fbq?: unknown; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

function carregarScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** Pixel da Meta e tag do Google: só entram depois do "Aceitar" (nada antes disso sai do navegador). */
function ligarMedicao(pixelMeta: string | null, tagGoogle: string | null) {
  const w = window as Janela;
  if (pixelMeta && !w.fbq) {
    const fbq = ((...a: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...a);
      else fbq.queue!.push(a);
    }) as NonNullable<Janela['fbq']>;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.push = fbq;
    w.fbq = fbq;
    w._fbq = fbq;
    carregarScript('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', pixelMeta);
    fbq('track', 'PageView');
  }
  if (tagGoogle && !w.gtag) {
    w.dataLayer = w.dataLayer ?? [];
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    carregarScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagGoogle)}`);
    w.gtag('js', new Date());
    w.gtag('config', tagGoogle);
  }
}

/**
 * Aviso de cookies do site público (LGPD): aparece só se a lotérica configurou pixel/tag; a escolha fica neste
 * navegador. Aceito = carrega a medição e conta os cliques no WhatsApp como contato. Recusado = nada é carregado.
 */
export function Consentimento({ slug, pixelMeta, tagGoogle, nome }: { slug: string; pixelMeta: string | null; tagGoogle: string | null; nome: string }) {
  const chave = `radar-cookies-${slug}`;
  const [escolha, setEscolha] = useState<'aceito' | 'recusado' | null | 'carregando'>('carregando');
  useEffect(() => {
    try {
      const v = localStorage.getItem(chave);
      setEscolha(v === 'aceito' || v === 'recusado' ? v : null);
    } catch {
      setEscolha(null);
    }
  }, [chave]);
  useEffect(() => {
    if (escolha !== 'aceito') return;
    ligarMedicao(pixelMeta, tagGoogle);
    const clique = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href*="wa.me"]');
      if (!a) return;
      const w = window as Janela;
      w.fbq?.('track', 'Contact');
      w.gtag?.('event', 'generate_lead', { method: 'WhatsApp' });
    };
    document.addEventListener('click', clique, true);
    return () => document.removeEventListener('click', clique, true);
  }, [escolha, pixelMeta, tagGoogle]);
  if (!pixelMeta && !tagGoogle) return null;
  const decidir = (v: 'aceito' | 'recusado') => {
    try {
      localStorage.setItem(chave, v);
    } catch {
      // vale só nesta visita
    }
    setEscolha(v);
  };
  if (escolha === null) {
    return (
      <div role="dialog" aria-label="Cookies" className="site-cartao fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl space-y-2 p-4 text-sm shadow-lg">
        <p>
          A {nome} usa cookies de medição {pixelMeta && tagGoogle ? 'da Meta e do Google' : pixelMeta ? 'da Meta' : 'do Google'} para saber quantas pessoas vêm dos anúncios e mostrar ofertas a quem já visitou. Nada é
          carregado sem a sua permissão.
        </p>
        <div className="flex gap-2">
          <button type="button" className="site-botao" onClick={() => decidir('aceito')}>
            Aceitar
          </button>
          <button type="button" className="site-botao-linha" onClick={() => decidir('recusado')}>
            Recusar
          </button>
        </div>
      </div>
    );
  }
  if (escolha === 'carregando') return null;
  return (
    <button
      type="button"
      className="site-suave underline"
      onClick={() => {
        try {
          localStorage.removeItem(chave);
        } catch {
          // ignora
        }
        setEscolha(null);
      }}
    >
      Preferências de cookies ({escolha === 'aceito' ? 'aceitos' : 'recusados'})
    </button>
  );
}
