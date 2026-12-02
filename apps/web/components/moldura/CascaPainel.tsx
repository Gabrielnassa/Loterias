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

/** Telas que não aparecem no menu (ou só aparecem com contas): o caminho mostrado no topo. */
const FORA_DO_MENU: [prefixo: string, grupo: string, titulo: string][] = [
  ['/lotericas/', 'Raio-X da abertura', 'Lotérica'],
  ['/estatisticas/lotericas/', 'Mercado', 'Ficha da lotérica'],
  ['/planos', 'Conta', 'Plano'],
  ['/conta', 'Conta', 'Minha conta'],
  ['/notificacoes', 'Conta', 'Notificações'],
  ['/monitoradas', 'Conta', 'Monitoradas'],
  ['/equipe', 'Conta', 'Equipe'],
  ['/comunicados', 'Conta', 'Comunicados'],
  ['/admin/lotericas', 'Administração', 'Aprovar lotéricas'],
  ['/concorrencia/raio', 'Raio-X da abertura', 'Concorrentes por distância'],
  ['/gestao', 'Loja física', 'Gestão da loja'],
  ['/aberturas', 'Raio-X da abertura', 'Aberturas'],
  ['/sem-permissao', 'Conta', 'Sem permissão'],
];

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
 * Casca do painel: menu lateral claro (marca, loja atual, menu por grupos, leitura do coletor, modo),
 * barra superior com o caminho da tela, a busca e as ações da conta, e a área de trabalho.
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
  const trilha = useMemo(() => {
    if (ativo) return { grupo: ativo.grupo.titulo, titulo: ativo.item.titulo };
    const f = FORA_DO_MENU.find(([p]) => caminho === p.replace(/\/$/, '') || caminho.startsWith(p));
    return f ? { grupo: f[1], titulo: f[2] } : null;
  }, [ativo, caminho]);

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
    <div className="lg:pl-[248px] print:pl-0">
      {gaveta ? <div className="fixed inset-0 z-40 bg-zinc-950/40 lg:hidden" onClick={() => setGaveta(false)} aria-hidden /> : null}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-zinc-200 bg-zinc-100 text-zinc-700 transition-transform duration-200 print:hidden lg:translate-x-0 dark:border-zinc-800 dark:bg-[#0d0d0c] dark:text-zinc-300 ${gaveta ? 'translate-x-0 shadow-flutuante' : '-translate-x-full'}`}
        aria-label="Menu principal"
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <Link href="/" className="rounded-md text-zinc-900 dark:text-zinc-100">
            <MarcaRadar />
          </Link>
          <button type="button" className="inline-flex size-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 lg:hidden dark:hover:bg-zinc-800 dark:hover:text-white" onClick={() => setGaveta(false)} aria-label="Fechar menu">
            <Icone nome="fechar" />
          </button>
        </div>

        {lojas?.itens.length ? (
          <Suspense>
            <LojaDoMenu lojas={lojas.itens} adicionarHref={lojas.adicionarHref} />
          </Suspense>
        ) : null}

        <nav className="flex-1 overflow-y-auto px-2.5 pb-4 pt-1 [scrollbar-width:thin]">
          {grupos.map((g) => {
            const contemAtivo = ativo?.grupo.id === g.id;
            const aberto = contemAtivo || !fechados.includes(g.id);
            return (
              <div key={g.id} className="mt-3 first:mt-0">
                <button
                  type="button"
                  onClick={() => alternarGrupo(g.id)}
                  aria-expanded={aberto}
                  className="group/grupo flex h-7 w-full items-center gap-2 rounded-md px-2 text-[12.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-200"
                >
                  <Icone nome={g.icone} className={`size-[15px] ${contemAtivo ? 'text-sky-700 dark:text-sky-300' : ''}`} />
                  <span className="flex-1 text-left">{g.titulo}</span>
                  <Icone nome="seta" className={`size-3 opacity-0 transition group-hover/grupo:opacity-100 group-focus-visible/grupo:opacity-100 ${aberto ? 'rotate-90' : ''}`} />
                </button>
                {aberto ? (
                  <ul className="mt-0.5 space-y-px">
                    {g.itens.map((i) => {
                      const eAtivo = ativo?.item.href === i.href;
                      return (
                        <li key={i.href}>
                          <Link
                            href={i.href}
                            aria-current={eAtivo ? 'page' : undefined}
                            className={`flex h-8 items-center gap-2 rounded-md pl-[31px] pr-2 text-[13.5px] transition-colors ${eAtivo ? 'bg-white font-medium text-zinc-900 shadow-painel ring-1 ring-zinc-200/90 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700/60' : 'text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'}`}
                          >
                            <span className="flex-1 truncate">{i.titulo}</span>
                            {i.bloqueada ? <Icone nome="cadeado" className="size-3 text-zinc-400" /> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
          {rodape ? <div className="mt-4 border-t border-zinc-200 px-2 pt-3 text-[13px] dark:border-zinc-800">{rodape}</div> : null}
        </nav>

        <div className="flex items-center gap-1 border-t border-zinc-200 px-2 py-2 text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="min-w-0 flex-1 [&_a:hover]:bg-zinc-200/60 dark:[&_a:hover]:bg-zinc-800">
            <StatusLeitura coletor={leitura.coletor} em={leitura.em} />
          </div>
          <AlternarModo className="text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white" />
        </div>
      </aside>

      <div className="papel flex min-h-screen flex-col">
        {faixas}
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-zinc-50/90 backdrop-blur-sm print:hidden dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-2 px-4 sm:px-6 lg:px-8">
            <button type="button" className="-ml-1.5 inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800" onClick={() => setGaveta(true)} aria-label="Abrir menu">
              <Icone nome="menu" className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              {trilha ? (
                <nav aria-label="Você está em" className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
                  <span className="hidden shrink-0 text-zinc-500 sm:inline dark:text-zinc-400">{trilha.grupo}</span>
                  <Icone nome="seta" className="hidden size-3 shrink-0 text-zinc-400 sm:inline dark:text-zinc-600" />
                  <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">{trilha.titulo}</span>
                </nav>
              ) : (
                <span className="text-zinc-900 lg:hidden dark:text-zinc-100">
                  <MarcaRadar tamanho={24} />
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPaleta(true)}
              className="hidden h-9 items-center gap-2 rounded-md border border-zinc-200 bg-white px-2.5 text-[13px] text-zinc-500 shadow-painel transition-colors hover:border-zinc-300 hover:text-zinc-800 md:flex dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
            >
              <Icone nome="busca" className="size-4" />
              <span className="w-40 text-left lg:w-52">Buscar tela ou lotérica</span>
              <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 text-[10.5px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPaleta(true)} className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="Buscar">
              <Icone nome="busca" className="size-5" />
            </button>
            <span aria-hidden className="mx-1 hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
            <AlternarVisao />
            <AlternarLetra />
            {topo ? <div className="flex shrink-0 items-center gap-0.5">{topo}</div> : null}
          </div>
        </header>
        <main key={caminho} className="mx-auto w-full max-w-[1280px] flex-1 animate-surgir px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
      <PaletaComandos aberta={paleta} fechar={() => setPaleta(false)} grupos={grupos} buscarLotericas={buscarLotericas} />
    </div>
  );
}
