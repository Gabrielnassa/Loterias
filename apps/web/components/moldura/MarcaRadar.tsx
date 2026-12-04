/**
 * Marca do Radar Lotérico: quadrado azul-petróleo com os anéis de alcance do radar e o "eco" em ocre
 * (o 1º bolão que aparece). Desenho próprio, estático (nada girando).
 */
export function MarcaRadar({ tamanho = 28, comNome = true }: { tamanho?: number; comNome?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg aria-hidden viewBox="0 0 32 32" width={tamanho} height={tamanho} className="shrink-0">
        <rect width="32" height="32" rx="8" fill="#16586b" />
        <g transform="translate(16 16) scale(0.92) translate(-16 -16)">
          <circle cx="16" cy="16" r="10.25" fill="none" stroke="#fff" strokeWidth="2.3" />
          <circle cx="16" cy="16" r="5.25" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.1" />
          <circle cx="16" cy="16" r="1.9" fill="#fff" />
          <circle cx="23.25" cy="8.75" r="3.6" fill="#e8b44c" stroke="#16586b" strokeWidth="1.6" />
        </g>
      </svg>
      {comNome ? (
        <span className="marca-nome whitespace-nowrap text-[15px] leading-none tracking-[-0.01em]">
          <span className="font-semibold">Radar</span> <span className="font-normal text-zinc-500 dark:text-zinc-400">Lotérico</span>
        </span>
      ) : null}
    </span>
  );
}
