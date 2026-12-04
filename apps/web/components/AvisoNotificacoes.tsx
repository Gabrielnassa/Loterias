'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const CHAVE = 'radar-aviso-push-adiado';
const ADIAR_MS = 7 * 86_400_000;

/**
 * Convite no Início para ligar os avisos NESTE aparelho: só aparece quando o navegador aceita Web Push, a pessoa
 * não recusou a permissão e este aparelho ainda não está inscrito. "Agora não" esconde por 7 dias (escolha no
 * navegador). Ligar mesmo é na Central de notificações, que pede a permissão e registra o aparelho.
 */
export function AvisoNotificacoes() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    try {
      const t = Number(localStorage.getItem(CHAVE));
      if (t && Date.now() - t < ADIAR_MS) return;
    } catch {
      /* sem armazenamento: mostra */
    }
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (Notification.permission === 'denied') return;
    (async () => {
      if (Notification.permission === 'granted') {
        const reg = await navigator.serviceWorker.getRegistration(`${BASE}/`);
        if (await reg?.pushManager.getSubscription()) return;
      }
      setVisivel(true);
    })().catch(() => {});
  }, []);

  if (!visivel) return null;
  const adiar = () => {
    try {
      localStorage.setItem(CHAVE, String(Date.now()));
    } catch {
      /* ignora */
    }
    setVisivel(false);
  };
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-sky-200 bg-sky-50/60 px-4 py-3 dark:border-sky-900 dark:bg-sky-950/30" aria-label="Avisos neste aparelho">
      <p className="min-w-0 flex-1 basis-64 text-sm">
        <strong className="font-semibold">Avisos neste aparelho estão desligados.</strong>{' '}
        <span className="text-zinc-600 dark:text-zinc-400">Vendas, mudança de página, &ldquo;pode zerar&rdquo; e resultados chegam mesmo com o Radar fechado.</span>
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link className="botao botao-primario" href="/notificacoes#este-aparelho">
          Ativar avisos
        </Link>
        <button type="button" className="botao" onClick={adiar}>
          Agora não
        </button>
      </div>
    </section>
  );
}
