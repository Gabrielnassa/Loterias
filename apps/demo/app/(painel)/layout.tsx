import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icone } from '@/components/moldura/icones';
import { RegistrarSW } from '@/components/RegistrarSW';
import { menuPara } from '@/lib/navegacao';
import { CascaDemo } from '@demo/CascaDemo';
import { FaixaDemo } from '@demo/FaixaDemo';
import { FaixaEspecial } from '@/components/FaixaEspecial';

/** Na demonstração todas as telas aparecem (você é o responsável de uma conta de exemplo) e não há coletor. */
const GRUPOS = menuPara(null, true);

export default function LayoutPainel({ children }: { children: ReactNode }) {
  const topo = (
    <>
      <Link href="/notificacoes" className="inline-flex size-10 items-center justify-center rounded-lg bg-white/[0.05] text-zinc-300 hover:bg-white/[0.09] hover:text-white" title="Notificações">
        <Icone nome="sino" className="size-5" />
        <span className="sr-only">Notificações</span>
      </Link>
      <Link href="/conta" className="flex h-10 items-center gap-2.5 rounded-lg pl-1 pr-2.5 hover:bg-white/[0.06]" title="Na demonstração você é o responsável de uma conta de exemplo">
        <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-lg bg-sky-500 text-[13px] font-semibold text-white">
          V
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[13.5px] font-semibold text-white">Você</span>
          <span className="block text-[11px] text-zinc-400">conta de exemplo · responsável</span>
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
      <CascaDemo grupos={GRUPOS} topo={topo} rodape={rodape} faixas={<><FaixaDemo /><FaixaEspecial agora={new Date()} /></>} leitura={{ coletor: false, em: null }} buscarLotericas plano="Gestão">
        {children}
      </CascaDemo>
      <RegistrarSW />
    </>
  );
}
