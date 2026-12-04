import Link from 'next/link';
import type { ReactNode } from 'react';
import type { IconeGrupo, IconeItem } from '@/lib/navegacao';
import { IconeMenu } from './moldura/IconeMenu';

/** Tons do ladrilho do ícone (um por assunto; o azul-petróleo é o da casa). */
export type TomTitulo = 'petroleo' | 'verde' | 'violeta' | 'ocre' | 'rosa' | 'azul';

const TONS: Record<TomTitulo, string> = {
  petroleo: 'bg-sky-600 text-white',
  verde: 'bg-emerald-600 text-white',
  violeta: 'bg-violet-600 text-white',
  ocre: 'bg-amber-500 text-white',
  rosa: 'bg-rose-500 text-white',
  azul: 'bg-blue-600 text-white',
};

/**
 * Título de cartão: ladrilho colorido com o ícone do assunto, título, linha de apoio e o atalho para a tela
 * completa à direita ("Abrir →"). Usar no topo de um `.cartao`.
 */
export function TituloCartao({
  icone,
  tom = 'petroleo',
  titulo,
  subtitulo,
  acao,
  className = 'mb-4',
}: {
  icone: IconeGrupo | IconeItem;
  tom?: TomTitulo;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  acao?: { href: string; texto: string } | ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <span aria-hidden className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${TONS[tom]}`}>
        <IconeMenu nome={icone} className="size-5" />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <h2 className="text-[16px] font-semibold leading-snug">{titulo}</h2>
        {subtitulo ? <p className="text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">{subtitulo}</p> : null}
      </div>
      {acao ? (
        <div className="shrink-0 pt-1 text-sm">
          {typeof acao === 'object' && acao !== null && 'href' in acao && 'texto' in acao ? (
            <Link href={acao.href} className="font-medium text-sky-700 hover:underline dark:text-sky-300">
              {acao.texto} →
            </Link>
          ) : (
            acao
          )}
        </div>
      ) : null}
    </div>
  );
}
