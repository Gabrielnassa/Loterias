'use client';

import { Bell } from 'lucide-react';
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
    <section className="cartao flex flex-wrap items-center gap-x-4 gap-y-3 py-4" aria-label="Avisos neste aparelho">
      <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
        <Bell className="size-5" strokeWidth={1.75} />
      </span>
      <p className="min-w-0 flex-1 basis-64 text-sm">
        <strong className="block text-[15px] font-semibold">Ligue os avisos neste aparelho</strong>
        <span className="text-zinc-600 dark:text-zinc-400">Vendas, mudança de página, &ldquo;pode zerar&rdquo; e resultados chegam na hora, mesmo com o Radar fechado.</span>
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link className="botao botao-primario" href="/notificacoes#este-aparelho">
          Ativar avisos
        </Link>
        <button type="button" className="botao border-transparent bg-transparent text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={adiar}>
          Agora não
        </button>
      </div>
    </section>
  );
}
