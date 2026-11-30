'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { GrupoMenu, ItemMenu } from '@/lib/navegacao';
import { AlternarModo } from './AlternarModo';
import { AlternarLetra } from './AlternarLetra';
import { LojaDoMenu } from './LojaDoMenu';
import { AlternarVisao } from './AlternarVisao';
import { Icone } from './icones';
import { MarcaRadar } from './MarcaRadar';
import { PaletaComandos } from './PaletaComandos';
import { StatusLeitura } from './StatusLeitura';

const CHAVE_FECHADOS = 'radar-menu-fechados';

/** O item do menu que corresponde ao caminho (o prefixo mais longo; "/" só no exato). */
export function itemAtivo(grupos: readonly GrupoMenu[], caminho: string): { grupo: GrupoMenu; item: ItemMenu } | null {
  let melhor: { grupo: GrupoMenu; item: ItemMenu } | null = null;
  for (const g of grupos)
    for (const i of g.itens) {
      const casa = i.href === '/' ? caminho === '/' : caminho === i.href || caminho.startsWith(`${i.href}/`);
      if (casa && (!melhor || i.href.length > melhor.item.href.length)) melhor = { grupo: g, item: i };
    }
  return melhor;
}

/**
 * Casca do painel: console lateral escuro (marca, busca, menu por grupos, leitura do coletor, modo),
 * barra superior com o caminho da tela e as ações da conta, e a área de trabalho em "papel milimetrado".
 * No celular o menu vira gaveta. Ctrl+K (ou /) abre a busca global.
 */
export function CascaPainel({
  grupos,
  topo,
  faixas,
  leitura,
  buscarLotericas,
  rodape,
  lojas,
  children,
}: {
  grupos: GrupoMenu[];
  topo?: ReactNode;
  faixas?: ReactNode;
  leitura: { coletor: boolean; em: string | null };
  buscarLotericas: boolean;
  rodape?: ReactNode;
  /** Lojas da pessoa para o seletor do menu (e onde adicionar outra). */
  lojas?: { itens: { codigoCaixa: string; nome: string }[]; adicionarHref: string | null };
  children: ReactNode;
}) {
  const caminho = usePathname() || '/';
  const [gaveta, setGaveta] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [fechados, setFechados] = useState<string[]>([]);
  const ativo = useMemo(() => itemAtivo(grupos, caminho), [grupos, caminho]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE_FECHADOS) ?? '[]') as unknown;
      if (Array.isArray(v)) setFechados(v.filter((x): x is string => typeof x === 'string'));
    } catch {
      // sem localStorage: todos abertos
    }
  }, []);
  useEffect(() => setGaveta(false), [caminho]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaleta((p) => !p);
        return;
      }
      const alvo = e.target as HTMLElement | null;
      const digitando = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.tagName === 'SELECT' || alvo.isContentEditable);
      if (e.key === '/' && !digitando && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setPaleta(true);
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const alternarGrupo = useCallback((id: string) => {
    setFechados((f) => {
      const novo = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      try {
        localStorage.setItem(CHAVE_FECHADOS, JSON.stringify(novo));
      } catch {
        // só nesta página
      }
      return novo;
    });
  }, []);

  return (
    <div className="lg:pl-64 print:pl-0">
      {gaveta ? <div className="fixed inset-0 z-40 bg-zinc-950/60 backdrop-blur-[2px] lg:hidden" onClick={() => setGaveta(false)} aria-hidden /> : null}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col print:hidden border-r border-white/[0.06] bg-[#0b1018] text-zinc-300 transition-transform duration-200 lg:translate-x-0 dark:bg-[#080c13] ${gaveta ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
        aria-label="Menu principal"
      >
        <div className="flex items-center justify-between px-4 pb-3 pt-4 text-zinc-100">
          <Link href="/" className="rounded-md outline-offset-4">
            <MarcaRadar />
          </Link>
          <button type="button" className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/5 hover:text-white lg:hidden" onClick={() => setGaveta(false)} aria-label="Fechar menu">
            <Icone nome="fechar" />
          </button>
        </div>

        {lojas?.itens.length ? (
          <Suspense>
            <LojaDoMenu lojas={lojas.itens} adicionarHref={lojas.adicionarHref} />
          </Suspense>
        ) : null}
        <button
          type="button"
          onClick={() => setPaleta(true)}
          className="mx-3 mb-3 flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left text-[13px] text-zinc-400 transition-colors hover:border-[#b8ef3d]/40 hover:text-zinc-200"
        >
          <Icone nome="busca" className="size-4" />
          <span className="flex-1">Buscar…</span>
          <kbd className="rounded border border-white/15 px-1 font-mono text-[10px] text-zinc-500">Ctrl K</kbd>
        </button>

        <nav className="flex-1 overflow-y-auto px-2 pb-4 [scrollbar-width:thin]">
          {grupos.map((g) => {
            const contemAtivo = ativo?.grupo.id === g.id;
            const aberto = contemAtivo || !fechados.includes(g.id);
            return (
              <div key={g.id} className="mt-1 first:mt-0">
                <button
                  type="button"
                  onClick={() => alternarGrupo(g.id)}
                  aria-expanded={aberto}
                  className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors hover:text-zinc-200 ${contemAtivo ? 'text-[#b8ef3d]' : 'text-zinc-500'}`}
                  style={{ fontStretch: '118%' }}
                >
                  <Icone nome={g.icone} className="size-[15px]" />
                  <span className="flex-1 text-left">{g.titulo}</span>
                  <Icone nome="seta" className={`size-3 transition-transform ${aberto ? 'rotate-90' : ''}`} />
                </button>
                {aberto ? (
                  <ul className="mb-1 ml-[15px] border-l border-white/[0.07] pl-1.5">
                    {g.itens.map((i) => {
                      const eAtivo = ativo?.item.href === i.href;
                      return (
                        <li key={i.href}>
                          <Link
                            href={i.href}
                            aria-current={eAtivo ? 'page' : undefined}
                            className={`relative flex items-center gap-2 rounded px-2 py-[5px] text-[13px] transition-colors ${eAtivo ? 'bg-white/[0.07] font-medium text-white' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'}`}
                          >
                            {eAtivo ? <span aria-hidden className="absolute -left-[7.5px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-[#b8ef3d] shadow-[0_0_8px_#b8ef3d]" /> : null}
                            <span className="flex-1 truncate">{i.titulo}</span>
                            {i.bloqueada ? <Icone nome="cadeado" className="size-3 text-zinc-500" /> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
          {rodape ? <div className="mt-3 border-t border-white/[0.06] px-2 pt-3 text-[13px]">{rodape}</div> : null}
        </nav>

        <div className="flex items-center gap-1 border-t border-white/[0.06] px-2 py-2 text-zinc-400">
          <div className="min-w-0 flex-1 [&_a:hover]:bg-white/5">
            <StatusLeitura coletor={leitura.coletor} em={leitura.em} />
          </div>
          <AlternarModo className="text-zinc-400 hover:bg-white/5 hover:text-white" />
        </div>
      </aside>

      <div className="papel flex min-h-screen flex-col">
        {faixas}
        <header className="sticky top-0 z-30 border-b print:hidden border-zinc-200/80 bg-zinc-50/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
            <button type="button" className="-ml-1 inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800" onClick={() => setGaveta(true)} aria-label="Abrir menu">
              <Icone nome="menu" className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              {ativo ? (
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className="rotulo hidden shrink-0 sm:inline">{ativo.grupo.titulo}</span>
                  <span className="hidden text-zinc-300 sm:inline dark:text-zinc-700">/</span>
                  <span className="truncate text-sm font-semibold" style={{ fontStretch: '108%' }}>
                    {ativo.item.titulo}
                  </span>
                </div>
              ) : (
                <span className="lg:hidden">
                  <MarcaRadar tamanho={26} />
                </span>
              )}
            </div>
            <AlternarLetra />
            <AlternarVisao />
            <button
              type="button"
              onClick={() => setPaleta(true)}
              className="hidden items-center gap-2 rounded-md border border-zinc-300 bg-white/70 px-2.5 py-1.5 text-[13px] text-zinc-500 transition-colors hover:border-sky-600/50 hover:text-zinc-800 md:flex dark:border-zinc-700 dark:bg-zinc-900/70 dark:hover:border-sky-400/50 dark:hover:text-zinc-200"
            >
              <Icone nome="busca" className="size-4" />
              <span className="w-44 text-left lg:w-56">Buscar tela ou lotérica</span>
              <kbd className="rounded border border-zinc-300 px-1 font-mono text-[10px] dark:border-zinc-700">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPaleta(true)} className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="Buscar">
              <Icone nome="busca" className="size-5" />
            </button>
            {topo ? <div className="flex shrink-0 items-center gap-1">{topo}</div> : null}
          </div>
        </header>
        <main key={caminho} className="mx-auto w-full max-w-7xl flex-1 animate-surgir px-4 py-6">
          {children}
        </main>
      </div>
      <PaletaComandos aberta={paleta} fechar={() => setPaleta(false)} grupos={grupos} buscarLotericas={buscarLotericas} />
    </div>
  );
}
