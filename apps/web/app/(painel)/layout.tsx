import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AvisoDados } from '@/components/Aviso';
import { FaixaEspecial } from '@/components/FaixaEspecial';
import { CascaPainel } from '@/components/moldura/CascaPainel';
import { Icone } from '@/components/moldura/icones';
import { RegistrarSW } from '@/components/RegistrarSW';
import { repositorioAvisos } from '@/lib/avisos/ativo';
import { NOME_PAPEL } from '@radar/core';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { menuPara } from '@/lib/navegacao';

export const metadata: Metadata = {
  title: { default: 'Radar Lotérico', template: '%s · Radar Lotérico' },
  description: 'Raio-X de Abertura: quem abre bolão, quando e em que colocação.',
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icones/icone-192.png', apple: '/icones/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Radar', statusBarStyle: 'black-translucent' },
};

export const viewport = { themeColor: '#f8f8f6' };

export default async function LayoutPainel({ children }: { children: ReactNode }) {
  const fonte = fonteDeDados();
  const [simulado, ctx, leitura] = await Promise.all([fonte.simulado(), contexto(), fonte.ultimaLeitura().catch(() => ({ coletor: true, em: null }))]);
  const avisos = ctx ? repositorioAvisos() : null;
  const naoLidas = ctx && avisos ? await avisos.naoLidas(ctx.usuario.id).catch(() => 0) : 0;
  // com contas ligadas, o menu mostra só as telas liberadas para a pessoa
  const grupos = menuPara(ctx);
  // lojas da pessoa (com contas, as da conta que ela pode ver) para o seletor do menu
  const minhas = await fonte.minhasLotericas().catch(() => []);
  const lojas = {
    itens: minhas.map((l) => ({ codigoCaixa: l.codigoCaixa, nome: l.nome })),
    adicionarHref: ctx && ctx.telas.includes('equipe') ? '/equipe#lojas' : null,
  };

  const faixas = (
    <>
      <AvisoDados simulado={simulado} />
      <FaixaEspecial agora={fonte.agora()} />
      {ctx?.plano && (ctx.plano.aviso || ctx.plano.motivo === 'teste') && ctx.telas.includes('plano') ? (
        <div className={`px-4 py-1.5 text-center text-xs ${ctx.plano.aviso ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200' : 'bg-sky-50 text-sky-900 dark:bg-sky-500/10 dark:text-sky-200'}`}>
          {ctx.plano.aviso ?? `Teste grátis com tudo liberado: faltam ${ctx.plano.diasRestantesTeste} ${ctx.plano.diasRestantesTeste === 1 ? 'dia' : 'dias'}.`}{' '}
          <Link className="underline" href="/planos">
            Ver planos
          </Link>
        </div>
      ) : null}
    </>
  );

  const topo = ctx ? (
    <>
      <Link href="/notificacoes" className="relative inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800" title="Notificações">
        <Icone nome="sino" className="size-5" />
        <span className="sr-only">Notificações</span>
        {naoLidas ? <span className="absolute right-1 top-1 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-semibold leading-4 text-white ring-2 ring-zinc-50 dark:ring-zinc-950">{naoLidas > 99 ? '99+' : naoLidas}</span> : null}
      </Link>
      <Link href="/conta" className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-zinc-200/60 dark:hover:bg-zinc-800" title={ctx.usuario.email}>
        <span aria-hidden className="inline-flex size-7 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white dark:bg-sky-600">
          {ctx.usuario.nome.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[13px] font-medium">{ctx.usuario.nome.split(' ')[0]}</span>
          {ctx.conta ? (
            <span className="block max-w-40 truncate text-[11px] text-zinc-500">
              {ctx.conta.nome}
              {ctx.papel ? ` · ${NOME_PAPEL[ctx.papel].toLowerCase()}` : ''}
            </span>
          ) : null}
        </span>
      </Link>
      <form method="post" action="/api/auth/sair">
        <button type="submit" title="Sair" className="inline-flex size-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200">
          <Icone nome="sair" className="size-[18px]" />
          <span className="sr-only">Sair</span>
        </button>
      </form>
    </>
  ) : null;

  return (
    <>
      <CascaPainel grupos={grupos} topo={topo} faixas={faixas} leitura={{ coletor: leitura.coletor, em: leitura.em ? leitura.em.toISOString() : null }} buscarLotericas={!ctx || ctx.telas.includes('raio-x')} lojas={lojas}>
        {children}
      </CascaPainel>
      <RegistrarSW />
    </>
  );
}
