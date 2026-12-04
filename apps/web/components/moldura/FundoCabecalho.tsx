import type { ReactNode } from 'react';

/**
 * Faixa escura do alto das telas (azul-petróleo, com os anéis do radar ao fundo e o eco em ocre): sempre no tom
 * escuro (`data-modo="escuro"` + `.cromo`), no modo claro e no escuro.
 */
export function FundoCabecalho({ children, className = '', eco = true }: { children: ReactNode; className?: string; eco?: boolean }) {
  return (
    <section data-modo="escuro" className={`cromo cabecalho-pagina relative overflow-hidden rounded-2xl border border-white/[0.07] text-zinc-200 print:hidden ${className}`}>
      <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -right-24 -top-28 size-[420px] text-white">
        <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeOpacity="0.05" strokeWidth="2" />
        <circle cx="200" cy="200" r="140" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="2" />
        <circle cx="200" cy="200" r="90" fill="none" stroke="currentColor" strokeOpacity="0.07" strokeWidth="2" />
        <circle cx="200" cy="200" r="40" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="2" />
        <path d="M200 200 L300 100" stroke="currentColor" strokeOpacity="0.07" strokeWidth="2" />
        {eco ? <circle cx="246" cy="154" r="6" fill="#e8b44c" fillOpacity="0.6" /> : null}
      </svg>
      <div className="relative">{children}</div>
    </section>
  );
}
