'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { MENU, type IconeGrupo, type IconeItem } from '@/lib/navegacao';
import { itemAtivo } from './CascaPainel';
import { FundoCabecalho } from './FundoCabecalho';
import { IconeMenu } from './IconeMenu';
import { ProximosEspeciais } from './ProximosEspeciais';

/**
 * Cabeçalho das telas: a faixa escura com o ladrilho do ícone da tela (o mesmo do menu), o grupo, o título, a
 * linha de apoio (children) e, à direita, as ações da tela ou os próximos concursos especiais. O ícone e o grupo
 * vêm do menu pela rota; `icone`/`grupo` valem para as telas fora do menu.
 */
export function CabecalhoPagina({
  titulo,
  children,
  acoes,
  icone,
  grupo,
  especiais = true,
}: {
  titulo: ReactNode;
  children?: ReactNode;
  acoes?: ReactNode;
  icone?: IconeItem | IconeGrupo;
  grupo?: string;
  /** Mostrar os próximos especiais à direita quando não há ações. */
  especiais?: boolean;
}) {
  const caminho = usePathname() || '/';
  const ativo = itemAtivo(MENU, caminho);
  const ic = icone ?? ativo?.item.icone ?? 'grade';
  const gr = grupo ?? ativo?.grupo.titulo ?? 'Radar Lotérico';
  return (
    <FundoCabecalho className="px-5 py-5 sm:px-7 sm:py-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white sm:size-14">
          <IconeMenu nome={ic} className="size-6 sm:size-7" />
        </span>
        <div className="min-w-0 flex-1 basis-72">
          <p className="text-[12.5px] font-medium text-sky-300">{gr}</p>
          <h1 className="mt-0.5 text-[24px] font-semibold leading-tight text-white sm:text-[28px]">{titulo}</h1>
          {children ? <div className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-zinc-300">{children}</div> : null}
        </div>
        {acoes ? <div className="flex flex-wrap items-center gap-2">{acoes}</div> : especiais ? <ProximosEspeciais /> : null}
      </div>
    </FundoCabecalho>
  );
}
