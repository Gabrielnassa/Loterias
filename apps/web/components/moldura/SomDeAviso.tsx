'use client';

import { useEffect, useState } from 'react';

/** Preferência deste aparelho (navegador): tocar um som quando chega aviso com o painel aberto. */
export const CHAVE_SOM_AVISO = 'radar-som-aviso';

function somLigado(): boolean {
  try {
    return localStorage.getItem(CHAVE_SOM_AVISO) === '1';
  } catch {
    return false;
  }
}

let contexto: AudioContext | null = null;

/** O navegador só libera o áudio depois de um toque/clique na página: o contexto nasce no 1º gesto. */
function prepararAudio() {
  if (contexto) return;
  try {
    contexto = new AudioContext();
  } catch {
    contexto = null;
  }
}

/** Duas notas curtas e suaves (gerado no navegador; nenhum arquivo de áudio). */
export function tocarAviso() {
  prepararAudio();
  const ctx = contexto;
  if (!ctx) return;
  void ctx.resume().catch(() => undefined);
  const agora = ctx.currentTime;
  for (const [i, freq] of [660, 880].entries()) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    const t = agora + i * 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.32);
  }
}

/**
 * Fica na casca do painel: quando o service worker recebe um push e avisa as janelas abertas
 * (`radar-aviso`), toca o som se este aparelho ligou a opção. Útil onde a notificação do sistema chega muda.
 */
export function OuvirAvisos() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const gesto = () => prepararAudio();
    window.addEventListener('pointerdown', gesto, { once: true });
    window.addEventListener('keydown', gesto, { once: true });
    const aoReceber = (e: MessageEvent) => {
      if ((e.data as { tipo?: string } | null)?.tipo === 'radar-aviso' && somLigado()) tocarAviso();
    };
    navigator.serviceWorker.addEventListener('message', aoReceber);
    return () => {
      window.removeEventListener('pointerdown', gesto);
      window.removeEventListener('keydown', gesto);
      navigator.serviceWorker.removeEventListener('message', aoReceber);
    };
  }, []);
  return null;
}

/** Liga/desliga o som neste aparelho (Notificações › Este aparelho). */
export function OpcaoSomAviso() {
  const [ligado, setLigado] = useState(false);
  useEffect(() => setLigado(somLigado()), []);
  function mudar(v: boolean) {
    setLigado(v);
    try {
      if (v) localStorage.setItem(CHAVE_SOM_AVISO, '1');
      else localStorage.removeItem(CHAVE_SOM_AVISO);
    } catch {
      /* navegador sem armazenamento: vale só nesta visita */
    }
    if (v) tocarAviso();
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label className="inline-flex items-center gap-2">
        <input type="checkbox" checked={ligado} onChange={(e) => mudar(e.target.checked)} />
        Tocar um som quando chegar aviso com o painel aberto
      </label>
      <button type="button" className="botao h-8 px-3 text-[13px]" onClick={tocarAviso}>
        Ouvir o som
      </button>
      <span className="text-xs text-zinc-500">Vale só para este navegador. Útil quando a notificação do computador chega sem som.</span>
    </div>
  );
}
