import Link from 'next/link';
import { diasAteAVirada, diaSP, proximaVirada, quandoEhAVirada } from '@radar/core';

/**
 * Faixa fina no topo de todas as telas com o próximo concurso especial (a Mega da Virada, na data do cronograma:
 * a de 2026 é em 01/01 às 11h) nos últimos 60 dias antes dele: quantos dias faltam e o atalho para o painel.
 */
export function FaixaEspecial({ agora }: { agora: Date }) {
  const v = proximaVirada(agora);
  const dias = diasAteAVirada(v, diaSP(agora));
  if (dias < 0 || dias > 60) return null;
  return (
    <Link
      href="/mega-da-virada"
      className="group flex items-center justify-center gap-2 border-b border-zinc-200 bg-white px-4 py-1.5 text-[12.5px] text-zinc-700 transition-colors hover:bg-zinc-50 print:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-[var(--color-ocre)]" />
      <span>
        <strong className="font-semibold text-zinc-900 dark:text-zinc-100">Mega da Virada</strong> {dias === 0 ? 'é hoje' : `em ${dias} ${dias === 1 ? 'dia' : 'dias'}`} ({quandoEhAVirada(v)}): filas, prêmio e contagem
      </span>
      <span aria-hidden className="text-zinc-400 transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
  );
}
