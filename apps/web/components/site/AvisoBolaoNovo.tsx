'use client';

import { useEffect, useState } from 'react';

function chaveParaBytes(base64: string): Uint8Array {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + pad).replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

type Estado = 'carregando' | 'sem-suporte' | 'negado' | 'desligado' | 'ligado';

/**
 * "Avise-me de bolão novo": o visitante liga o Web Push do site da lotérica (anônimo; no máximo 1 aviso a cada
 * 3 h, nunca de madrugada). O service worker do site fica só no endereço do site.
 */
export function AvisoBolaoNovo({ slug, chavePublica }: { slug: string; chavePublica: string }) {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [erro, setErro] = useState<string | null>(null);
  // no domínio próprio o site está na raiz; no endereço do sistema, em /{slug}
  const escopo = () => (location.pathname.startsWith(`/${slug}`) ? `/${slug}` : '/');

  useEffect(() => {
    (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setEstado('sem-suporte');
      if (Notification.permission === 'denied') return setEstado('negado');
      const reg = await navigator.serviceWorker.getRegistration(escopo());
      const sub = await reg?.pushManager.getSubscription();
      setEstado(sub ? 'ligado' : 'desligado');
    })().catch(() => setEstado('sem-suporte'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function ligar() {
    setErro(null);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== 'granted') return setEstado(permissao === 'denied' ? 'negado' : 'desligado');
      const reg = await navigator.serviceWorker.register('/sw-site.js', { scope: escopo() });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chavePublica) as BufferSource }));
      const r = await fetch(`/api/site/${slug}/inscricao`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
      if (!r.ok) throw new Error('não deu para registrar agora');
      setEstado('ligado');
    } catch (e) {
      setErro((e as Error).message || 'não deu para ligar o aviso');
    }
  }

  async function desligar() {
    const reg = await navigator.serviceWorker.getRegistration(escopo());
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch(`/api/site/${slug}/inscricao`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setEstado('desligado');
  }

  if (estado === 'carregando' || estado === 'sem-suporte') return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {estado === 'ligado' ? (
        <>
          <span>Você vai receber um aviso quando entrar bolão novo.</span>
          <button type="button" className="site-botao-linha" onClick={desligar}>
            Parar de avisar
          </button>
        </>
      ) : estado === 'negado' ? (
        <span className="site-suave">Os avisos estão bloqueados neste navegador (libere nas configurações do site).</span>
      ) : (
        <button type="button" className="site-botao-linha" onClick={ligar}>
          Avise-me de bolão novo
        </button>
      )}
      {erro ? <span className="site-suave">{erro}</span> : null}
    </div>
  );
}
