'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { estadoPelaIdade, type EstadoColetor } from '@radar/core';

/**
 * Indicador da última leitura da vitrine: "Leitura há 12 s", "Sem leitura nova há 7 min" (atrasado) ou
 * "Coletor parado". Com coletor, confere de novo a cada 30 s (o layout não é refeito ao navegar).
 */
export function StatusLeitura({ coletor, em, compacto = false }: { coletor: boolean; em: string | null; compacto?: boolean }) {
  const [ultima, setUltima] = useState<number | null>(em ? Date.parse(em) : null);
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), 5000);
    if (!coletor) return () => clearInterval(relogio);
    const conferir = async () => {
      try {
        const r = await fetch('/api/status?resumo=1', { cache: 'no-store' });
        if (!r.ok) return;
        const j = (await r.json()) as { ultimaLeitura: string | null };
        setUltima(j.ultimaLeitura ? Date.parse(j.ultimaLeitura) : null);
      } catch {
        // sem rede: mantém o último valor (a idade continua crescendo)
      }
    };
    const t = setInterval(conferir, 30_000);
    return () => {
      clearInterval(relogio);
      clearInterval(t);
    };
  }, [coletor]);

  let estado: EstadoColetor | 'simulacao';
  let texto: string;
  if (!coletor) {
    estado = 'simulacao';
    texto = 'Simulação (sem coletor)';
  } else {
    const idadeS = ultima === null ? null : Math.max(0, Math.round((agora - ultima) / 1000));
    estado = estadoPelaIdade(idadeS);
    texto = idadeS === null ? 'Coletor sem leituras' : estado === 'ok' ? `Leitura há ${idade(idadeS)}` : estado === 'atrasado' ? `Sem leitura nova há ${idade(idadeS)}` : `Coletor parado há ${idade(idadeS)}`;
  }
  const cor = { ok: 'bg-emerald-500 ring-[3px] ring-emerald-500/20', atrasado: 'bg-amber-400', parado: 'bg-rose-500', 'sem-leituras': 'bg-rose-500', simulacao: 'bg-zinc-400' }[estado];
  return (
    <Link href="/status" title="Status do coletor" className={`inline-flex min-w-0 items-center gap-2 rounded-md text-xs transition-colors ${compacto ? '' : 'px-2 py-1.5'}`}>
      {/* idade muda a cada segundo: o texto do servidor e o da hidratação podem diferir; o relógio corrige em 5 s */}
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${cor} ${''}`} suppressHydrationWarning />
      <span suppressHydrationWarning className={`truncate ${estado === 'atrasado' ? 'text-amber-700 dark:text-amber-300' : estado === 'parado' || estado === 'sem-leituras' ? 'text-rose-700 dark:text-rose-300' : ''}`}>{texto}</span>
    </Link>
  );
}

function idade(s: number): string {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h`;
  return `${Math.floor(h / 24)} dias`;
}
