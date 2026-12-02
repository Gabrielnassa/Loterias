'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const CHAVE = 'radar-atualizar';
const OPCOES = [30, 60, 300] as const;

/**
 * Recarrega os dados da página sozinho (o Monitoramento acompanha a vitrine). A pessoa escolhe o intervalo
 * (30 s, 1 min, 5 min) ou pausa; a escolha fica neste navegador.
 */
export function AtualizarSozinho({ segundos = 60 }: { segundos?: number }) {
  const router = useRouter();
  const [ultima, setUltima] = useState(() => new Date());
  const [intervalo, setIntervalo] = useState<number>(segundos);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as { s?: number; p?: boolean } | null;
      if (v && OPCOES.includes(v.s as (typeof OPCOES)[number])) setIntervalo(v.s!);
      if (v?.p) setPausado(true);
    } catch {
      // sem armazenamento: vale o padrão
    }
  }, []);
  useEffect(() => {
    if (pausado) return;
    const id = setInterval(() => {
      router.refresh();
      setUltima(new Date());
    }, intervalo * 1000);
    return () => clearInterval(id);
  }, [router, intervalo, pausado]);
  const guardar = (s: number, p: boolean) => {
    setIntervalo(s);
    setPausado(p);
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ s, p }));
    } catch {
      // só nesta página
    }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs text-zinc-500" suppressHydrationWarning>
      <label className="inline-flex items-center gap-1">
        atualiza
        <select value={pausado ? 'pausa' : String(intervalo)} onChange={(e) => (e.target.value === 'pausa' ? guardar(intervalo, true) : guardar(Number(e.target.value), false))} className="campo h-7 px-1.5 text-xs" aria-label="Intervalo de atualização">
          <option value="30">a cada 30 s</option>
          <option value="60">a cada 1 min</option>
          <option value="300">a cada 5 min</option>
          <option value="pausa">pausado</option>
        </select>
      </label>
      <span suppressHydrationWarning>última {ultima.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
      {pausado ? (
        <button type="button" className="link" onClick={() => router.refresh()}>
          atualizar agora
        </button>
      ) : null}
    </span>
  );
}
