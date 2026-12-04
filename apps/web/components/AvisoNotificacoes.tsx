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
    <section className="cartao flex flex-wrap items-center gap-x-5 gap-y-3 border-l-[3px] border-l-sky-700 py-3.5 dark:border-l-sky-400" aria-label="Avisos neste aparelho">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      </span>
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">Receba os avisos neste aparelho</p>
        <p className="text-[13px] text-zinc-600 dark:text-zinc-400">Venda dos seus bolões, mudança de página, &ldquo;pode zerar&rdquo; e resultados chegam na hora, mesmo com o Radar fechado.</p>
      </div>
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
