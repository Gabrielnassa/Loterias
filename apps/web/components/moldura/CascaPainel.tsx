'use client';

import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CHAVE_MENU } from '@/lib/modo';
import type { GrupoMenu, ItemMenu } from '@/lib/navegacao';
import { AlternarModo } from './AlternarModo';
import { AlternarLetra } from './AlternarLetra';
import { LojaDoMenu } from './LojaDoMenu';
import { AlternarVisao } from './AlternarVisao';
import { Icone } from './icones';
import { IconeMenu } from './IconeMenu';
import { MarcaRadar } from './MarcaRadar';
import { PaletaComandos } from './PaletaComandos';
import { StatusLeitura } from './StatusLeitura';
import { OuvirAvisos } from './SomDeAviso';

const CHAVE_ABERTOS = 'radar-menu-abertos';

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
 * Casca do painel: moldura escura em azul-petróleo (`.cromo`) com o menu lateral (marca, telas soltas do
 * Painel, grupos recolhíveis com um ícone por tela, a loja atual num cartão no pé, leitura do coletor e modo)
 * e a barra do topo (caminho da tela, busca, ações da conta); a área de trabalho fica clara (ou escura no
 * modo escuro). Abre o grupo da tela atual (que também fecha no clique, até a próxima tela) e os que a pessoa
 * abriu (lembrados no navegador). No computador o menu recolhe numa coluna de ícones (botão no topo; escolha no
 * navegador, aplicada antes da 1ª pintura por `html[data-menu]`); no celular vira gaveta. Ctrl+K (ou /) abre a
 * busca global.
 */
export function CascaPainel({
  grupos,
  topo,
  faixas,
  leitura,
  buscarLotericas,
  rodape,
  lojas,
  plano,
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
  /** Nome do plano da conta (selo no cartão da loja). */
  plano?: string | null;
  children: ReactNode;
}) {
  const caminho = usePathname() || '/';
  const [gaveta, setGaveta] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [abertos, setAbertos] = useState<string[]>([]);
  /** Grupo da tela atual que a pessoa fechou (vale até mudar de tela). */
  const [fechadoAtivo, setFechadoAtivo] = useState<string | null>(null);
  const [recolhido, setRecolhido] = useState(false);
  const ativo = useMemo(() => itemAtivo(grupos, caminho), [grupos, caminho]);
  const trilha = useMemo(() => {
    if (ativo) return { grupo: ativo.grupo.titulo, titulo: ativo.item.titulo };
    const f = FORA_DO_MENU.find(([p]) => caminho === p.replace(/\/$/, '') || caminho.startsWith(p));
    return f ? { grupo: f[1], titulo: f[2] } : null;
  }, [ativo, caminho]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE_ABERTOS) ?? '[]') as unknown;
      if (Array.isArray(v)) setAbertos(v.filter((x): x is string => typeof x === 'string'));
    } catch {
      // sem localStorage: só o grupo da tela atual aberto
    }
  }, []);
  useEffect(() => {
    setGaveta(false);
    setFechadoAtivo(null);
  }, [caminho]);
  useEffect(() => setRecolhido(document.documentElement.dataset.menu === 'recolhido'), []);

  const recolher = useCallback((sim: boolean) => {
    setRecolhido(sim);
    if (sim) document.documentElement.dataset.menu = 'recolhido';
    else delete document.documentElement.dataset.menu;
    try {
      if (sim) localStorage.setItem(CHAVE_MENU, 'recolhido');
      else localStorage.removeItem(CHAVE_MENU);
    } catch {
      // só nesta página
    }
  }, []);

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

  const guardarAbertos = (novo: string[]) => {
    try {
      localStorage.setItem(CHAVE_ABERTOS, JSON.stringify(novo));
    } catch {
      // só nesta página
    }
    return novo;
  };
  const grupoAtivo = ativo?.grupo.id ?? null;
  const alternarGrupo = useCallback(
    (id: string) => {
      // menu recolhido: o clique no grupo abre o menu com o grupo aberto
      if (recolhido) {
        recolher(false);
        if (id === grupoAtivo) setFechadoAtivo(null);
        else setAbertos((f) => (f.includes(id) ? f : guardarAbertos([...f, id])));
        return;
      }
      if (id === grupoAtivo) {
        setFechadoAtivo((f) => (f === id ? null : id));
        // fechou o grupo da tela atual: também sai da lista dos abertos
        setAbertos((f) => (f.includes(id) && fechadoAtivo !== id ? guardarAbertos(f.filter((x) => x !== id)) : f));
        return;
      }
      setAbertos((f) => guardarAbertos(f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    },
    [recolhido, recolher, grupoAtivo, fechadoAtivo],
  );

  const linkItem = (i: ItemMenu, dentro: boolean) => {
    const eAtivo = ativo?.item.href === i.href;
    return (
      <li key={i.href}>
        <Link
          href={i.href}
          aria-current={eAtivo ? 'page' : undefined}
          title={recolhido && !dentro ? i.titulo : undefined}
          className={`group/item flex items-center gap-3 rounded-lg pr-2 transition-colors ${dentro ? 'h-9 pl-[18px] text-[13.5px]' : 'item-menu h-10 pl-1.5 text-[14px]'} ${eAtivo ? 'bg-white/[0.09] font-medium text-white' : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'}`}
        >
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-md transition-colors ${dentro ? 'size-7' : 'size-8'} ${eAtivo ? 'bg-sky-500 text-white' : 'bg-white/[0.05] text-zinc-400 group-hover/item:text-zinc-100'}`}
          >
            <IconeMenu nome={i.icone} className={dentro ? 'size-4' : 'size-[18px]'} />
          </span>
          <span className="rotulo-menu flex-1 truncate">{i.titulo}</span>
          {i.bloqueada ? <Icone nome="cadeado" className="so-menu-aberto size-3.5 text-zinc-500" /> : null}
        </Link>
      </li>
    );
  };

  return (
    <div className="casca-painel lg:pl-[264px] print:pl-0">
      {gaveta ? <div className="fixed inset-0 z-40 bg-zinc-950/50 lg:hidden" onClick={() => setGaveta(false)} aria-hidden /> : null}
      <aside
        data-modo="escuro"
        id="menu-lateral"
        className={`cromo menu-lateral fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-white/[0.06] transition-transform duration-200 print:hidden lg:translate-x-0 ${gaveta ? 'translate-x-0 shadow-flutuante' : '-translate-x-full'}`}
        aria-label="Menu principal"
      >
        <div className="cabeca-menu flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
          <Link href="/" className="rounded-md text-white">
            <MarcaRadar tamanho={30} />
          </Link>
          <button type="button" className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/[0.06] hover:text-white lg:hidden" onClick={() => setGaveta(false)} aria-label="Fechar menu">
            <Icone nome="fechar" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-4 [scrollbar-width:thin]">
          {grupos.map((g) => {
            if (g.solto) return <ul key={g.id} className="mb-2 space-y-0.5">{g.itens.map((i) => linkItem(i, false))}</ul>;
            const contemAtivo = grupoAtivo === g.id;
            const aberto = contemAtivo ? fechadoAtivo !== g.id : abertos.includes(g.id);
            return (
              <div key={g.id} className="mt-0.5">
                <button
                  type="button"
                  onClick={() => alternarGrupo(g.id)}
                  aria-expanded={recolhido ? false : aberto}
                  title={recolhido ? g.titulo : undefined}
                  className={`item-menu group/grupo flex h-10 w-full items-center gap-3 rounded-lg pl-1.5 pr-2 text-[14px] transition-colors hover:bg-white/[0.05] hover:text-white ${contemAtivo ? 'text-white' : 'text-zinc-300'}`}
                >
                  <span
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors ${contemAtivo && recolhido ? 'bg-sky-500 text-white' : contemAtivo ? 'bg-white/[0.05] text-sky-300' : 'bg-white/[0.05] text-zinc-400 group-hover/grupo:text-zinc-100'}`}
                  >
                    <IconeMenu nome={g.icone} />
                  </span>
                  <span className="rotulo-menu flex-1 truncate text-left">{g.titulo}</span>
                  <Icone nome="seta" className={`so-menu-aberto size-3.5 text-zinc-500 transition-transform ${aberto ? 'rotate-90' : ''}`} />
                </button>
                {aberto ? <ul className="submenu mb-1.5 mt-0.5 space-y-0.5 border-l border-white/[0.07] ml-[22px] pl-0">{g.itens.map((i) => linkItem(i, true))}</ul> : null}
              </div>
            );
          })}
          {rodape ? <div className="so-menu-aberto mt-4 border-t border-white/[0.07] px-2 pt-3 text-[13px]">{rodape}</div> : null}
        </nav>

        {lojas?.itens.length ? (
          <Suspense>
            <div className="so-menu-aberto">
              <LojaDoMenu lojas={lojas.itens} adicionarHref={lojas.adicionarHref} plano={plano ?? null} />
            </div>
          </Suspense>
        ) : null}

        <div className="rodape-menu flex items-center gap-1 border-t border-white/[0.06] px-3 py-2 text-zinc-400">
          <div className="so-menu-aberto min-w-0 flex-1 [&_a:hover]:bg-white/[0.06]">
            <StatusLeitura coletor={leitura.coletor} em={leitura.em} />
          </div>
          <AlternarModo className="text-zinc-400 hover:bg-white/[0.06] hover:text-white" />
        </div>
      </aside>

      <div className="papel flex min-h-screen flex-col">
        <header data-modo="escuro" className="cromo sticky top-0 z-30 border-b border-white/[0.06] print:hidden">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
            <button type="button" className="-ml-1.5 inline-flex size-10 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.06] lg:hidden" onClick={() => setGaveta(true)} aria-label="Abrir menu">
              <Icone nome="menu" className="size-5" />
            </button>
            <button
              type="button"
              className="-ml-1.5 mr-1 hidden size-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-white lg:inline-flex"
              onClick={() => recolher(!recolhido)}
              aria-controls="menu-lateral"
              aria-expanded={!recolhido}
              aria-label={recolhido ? 'Abrir o menu lateral' : 'Recolher o menu lateral'}
              title={recolhido ? 'Abrir o menu lateral' : 'Recolher o menu lateral'}
            >
              {recolhido ? <PanelLeftOpen aria-hidden className="size-5" strokeWidth={1.75} /> : <PanelLeftClose aria-hidden className="size-5" strokeWidth={1.75} />}
            </button>
            <div className="min-w-0 flex-1">
              {trilha ? (
                <nav aria-label="Você está em" className="flex min-w-0 items-center gap-1.5 text-[14px]">
                  <span className="hidden shrink-0 text-zinc-400 sm:inline">{trilha.grupo}</span>
                  <Icone nome="seta" className="hidden size-3 shrink-0 text-zinc-500 sm:inline" />
                  <span className="truncate font-medium text-white">{trilha.titulo}</span>
                </nav>
              ) : (
                <span className="text-white lg:hidden">
                  <MarcaRadar tamanho={26} />
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPaleta(true)}
              className="hidden h-10 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-[13px] text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100 md:flex"
            >
              <Icone nome="busca" className="size-4" />
              <span className="w-40 text-left lg:w-52">Buscar tela ou lotérica</span>
              <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 text-[10.5px] text-zinc-400">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPaleta(true)} className="inline-flex size-10 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.06] md:hidden" aria-label="Buscar">
              <Icone nome="busca" className="size-5" />
            </button>
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
            <AlternarVisao />
            <AlternarLetra />
            {topo ? <div className="flex shrink-0 items-center gap-1">{topo}</div> : null}
          </div>
        </header>
        {faixas}
        <main key={caminho} className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <OuvirAvisos />
          {children}
        </main>
      </div>
      <PaletaComandos aberta={paleta} fechar={() => setPaleta(false)} grupos={grupos} buscarLotericas={buscarLotericas} />
    </div>
  );
}
