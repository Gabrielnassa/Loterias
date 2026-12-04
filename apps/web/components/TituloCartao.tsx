import Link from 'next/link';
import type { ReactNode } from 'react';
import type { IconeGrupo, IconeItem } from '@/lib/navegacao';
import { textoSobreCor } from '@/lib/cor';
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
 * completa à direita ("Abrir →"). Usar no topo de um `.cartao`. `cor` (#rrggbb, ex.: a cor da loteria) vale no lugar do
 * tom, com o ícone em branco ou tinta pelo contraste.
 */
export function TituloCartao({
  icone,
  tom = 'petroleo',
  cor,
  titulo,
  subtitulo,
  acao,
  className = 'mb-4',
}: {
  icone: IconeGrupo | IconeItem;
  tom?: TomTitulo;
  cor?: string;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  acao?: { href: string; texto: string } | ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-start gap-x-3 gap-y-2 ${className}`}>
      <span
        aria-hidden
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${cor ? '' : TONS[tom]}`}
        style={cor ? { background: cor, color: textoSobreCor(cor) } : undefined}
      >
        <IconeMenu nome={icone} className="size-5" />
      </span>
      {/* base de 16rem: no celular a ação desce para a linha de baixo em vez de espremer o texto */}
      <div className="min-w-0 flex-1 basis-64 pt-0.5">
        <h2 className="text-[16px] font-semibold leading-snug">{titulo}</h2>
        {subtitulo ? <p className="text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">{subtitulo}</p> : null}
      </div>
      {acao ? (
        <div className="ml-auto shrink-0 pt-1 text-sm">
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
