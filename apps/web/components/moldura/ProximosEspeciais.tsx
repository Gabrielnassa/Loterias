'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { diaSP, MODALIDADES, proximosEspeciais, type EspecialProximo } from '@radar/core';
import { fmtDataCurta, fmtInt } from '@/lib/formato';

const hm = (d: Date) => d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
const semana = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short' });
const dow = (d: Date) => semana.format(d).replace('.', '');

/**
 * Os dois próximos concursos especiais e quando os bolões abrem, calculados no aparelho (o calendário é o de
 * referência; na tela Calendário vale o do banco). Aparece depois da 1ª pintura, para não divergir do servidor.
 */
export function ProximosEspeciais() {
  const [lista, setLista] = useState<EspecialProximo[] | null>(null);
  useEffect(() => {
    const agora = new Date();
    setLista(proximosEspeciais(agora, diaSP(agora), 2));
  }, []);
  if (!lista?.length) return <div aria-hidden className="hidden h-[58px] w-64 lg:block" />;
  return (
    <Link href="/calendario" className="block shrink-0 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-[12.5px] leading-[1.55] transition-colors hover:bg-white/[0.08]">
      {lista.map((e, i) => (
        <span key={`${e.modalidade}${e.numero}`} className="flex items-center gap-2 whitespace-nowrap">
          <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: MODALIDADES[e.modalidade].cor }} />
          <span className="w-[68px] shrink-0 text-zinc-400">{i === 0 ? 'Especial' : 'Em seguida'}</span>
          <strong className="font-semibold text-white">
            {MODALIDADES[e.modalidade].nome} {e.numero ? fmtInt(e.numero) : ''}
          </strong>
          <span className="text-zinc-400">
            · {e.abreEm && e.abreEm.getTime() > Date.now() ? `abre ${dow(e.abreEm)} ${fmtDataCurta(e.abreEm)} ${hm(e.abreEm)}` : `sorteio ${dow(e.sorteioEm)} ${fmtDataCurta(e.sorteioEm)}`}
          </span>
        </span>
      ))}
    </Link>
  );
}
