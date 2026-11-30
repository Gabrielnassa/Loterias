/**
 * Marca do Radar Lotérico: um visor de radar com a varredura girando e um eco (o 1º bolão que aparece).
 * Desenho próprio. A varredura para com "reduzir movimento".
 */
export function MarcaRadar({ tamanho = 34, comNome = true }: { tamanho?: number; comNome?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="relative inline-block shrink-0 overflow-hidden rounded-full" style={{ width: tamanho, height: tamanho, background: 'radial-gradient(circle, #13261a 0%, #0a1410 70%)', boxShadow: 'inset 0 0 0 1px rgb(184 239 61 / 0.45), 0 0 18px -6px rgb(184 239 61 / 0.6)' }}>
        <svg viewBox="0 0 40 40" className="absolute inset-0 size-full">
          <circle cx="20" cy="20" r="13" fill="none" stroke="rgb(184 239 61 / 0.28)" strokeWidth="0.8" />
          <circle cx="20" cy="20" r="6.5" fill="none" stroke="rgb(184 239 61 / 0.28)" strokeWidth="0.8" />
          <path d="M20 1v38M1 20h38" stroke="rgb(184 239 61 / 0.16)" strokeWidth="0.6" />
        </svg>
        <span className="absolute inset-0 animate-varredura" style={{ background: 'conic-gradient(from 0deg, rgb(184 239 61 / 0.75), rgb(184 239 61 / 0) 70deg, transparent 360deg)' }} />
        <span className="absolute size-[14%] animate-pulso rounded-full bg-[#d9ff7a]" style={{ left: '62%', top: '26%', boxShadow: '0 0 6px #d9ff7a' }} />
      </span>
      {comNome ? (
        <span className="leading-none">
          <span className="block text-[15px] font-extrabold uppercase tracking-[0.2em]" style={{ fontStretch: '125%' }}>
            Radar
          </span>
          <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.32em] opacity-60">lotérico</span>
        </span>
      ) : null}
    </span>
  );
}
