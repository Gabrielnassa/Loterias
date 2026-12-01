import Link from 'next/link';
import type { ReactNode } from 'react';
import { CascaPainel } from '@/components/moldura/CascaPainel';
import { Icone } from '@/components/moldura/icones';
import { RegistrarSW } from '@/components/RegistrarSW';
import { menuPara } from '@/lib/navegacao';
import { FaixaDemo } from '@demo/FaixaDemo';
import { FaixaEspecial } from '@/components/FaixaEspecial';

/** Na demonstração todas as telas aparecem (você é o responsável de uma conta de exemplo) e não há coletor. */
const GRUPOS = menuPara(null, true);

export default function LayoutPainel({ children }: { children: ReactNode }) {
  const topo = (
    <>
      <Link href="/notificacoes" className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800" title="Notificações">
        <Icone nome="sino" className="size-5" />
        <span className="sr-only">Notificações</span>
      </Link>
      <Link href="/conta" className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-zinc-200/60 dark:hover:bg-zinc-800" title="Na demonstração você é o responsável de uma conta de exemplo">
        <span aria-hidden className="inline-flex size-7 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white dark:bg-sky-600">
          V
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[13px] font-medium">Você</span>
          <span className="block text-[11px] text-zinc-500">conta de exemplo · responsável</span>
        </span>
      </Link>
    </>
  );
  const rodape = (
    <Link href="/loterica-trevo-de-ouro" className="flex items-center justify-between rounded px-2 py-1.5 text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100">
      <span>Site de exemplo da lotérica</span>
      <Icone nome="seta" className="size-3" />
    </Link>
  );
  return (
    <>
      <CascaPainel grupos={GRUPOS} topo={topo} rodape={rodape} faixas={<><FaixaDemo /><FaixaEspecial agora={new Date()} /></>} leitura={{ coletor: false, em: null }} buscarLotericas>
        {children}
      </CascaPainel>
      <RegistrarSW />
    </>
  );
}
