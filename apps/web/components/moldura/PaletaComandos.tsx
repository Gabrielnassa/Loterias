'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GrupoMenu, IconeItem } from '@/lib/navegacao';
import { Icone } from './icones';
import { IconeMenu } from './IconeMenu';

interface Loterica {
  codigoCaixa: string;
  nome: string;
  cidade: string;
  uf: string;
}

type Resultado = { tipo: 'tela'; href: string; titulo: string; grupo: string; icone: IconeItem; bloqueada?: boolean } | { tipo: 'loterica'; href: string; titulo: string; grupo: string };

const sem = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/**
 * Busca global (Ctrl+K ou /): telas do menu e lotéricas (nome, cidade ou código, pela mesma API da busca).
 * Setas para escolher, Enter para abrir, Esc para fechar.
 */
export function PaletaComandos({ aberta, fechar, grupos, buscarLotericas }: { aberta: boolean; fechar: () => void; grupos: GrupoMenu[]; buscarLotericas: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [lotericas, setLotericas] = useState<Loterica[]>([]);
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (aberta) {
      setQ('');
      setSel(0);
      setLotericas([]);
      requestAnimationFrame(() => entrada.current?.focus());
    }
  }, [aberta]);

  useEffect(() => {
    if (!buscarLotericas || q.trim().length < 2) {
      setLotericas([]);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/lotericas?q=${encodeURIComponent(q.trim())}&limite=6`, { signal: ctl.signal });
        if (r.ok) setLotericas(((await r.json()) as { lotericas: Loterica[] }).lotericas ?? []);
      } catch {
        // busca cancelada
      }
    }, 140);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q, buscarLotericas]);

  const resultados = useMemo<Resultado[]>(() => {
    const termos = sem(q).split(/\s+/).filter(Boolean);
    const telas: Resultado[] = grupos.flatMap((g) =>
      g.itens
        .filter((i) => {
          if (!termos.length) return true;
          const alvo = sem(`${i.titulo} ${g.titulo} ${i.busca ?? ''}`);
          return termos.every((t) => alvo.includes(t));
        })
        .map((i) => ({ tipo: 'tela' as const, href: i.href, titulo: i.titulo, grupo: g.titulo, icone: i.icone, ...(i.bloqueada ? { bloqueada: true } : {}) })),
    );
    const lots: Resultado[] = lotericas.map((l) => ({ tipo: 'loterica', href: `/lotericas/${l.codigoCaixa}`, titulo: l.nome, grupo: `${l.cidade}/${l.uf} · ${l.codigoCaixa}` }));
    return termos.length ? [...lots, ...telas].slice(0, 14) : telas.slice(0, 14);
  }, [q, grupos, lotericas]);

  useEffect(() => {
    if (sel >= resultados.length) setSel(Math.max(0, resultados.length - 1));
  }, [resultados.length, sel]);

  if (!aberta) return null;

  const abrir = (r: Resultado | undefined) => {
    if (!r) return;
    fechar();
    router.push(r.href);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-zinc-950/35 px-3 pt-[12vh]" onMouseDown={fechar} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar tela ou lotérica"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-xl animate-surgir overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-flutuante dark:border-zinc-700 dark:bg-zinc-900"
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <Icone nome="busca" className="size-[18px] text-zinc-400" />
          <input
            ref={entrada}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSel((s) => Math.min(resultados.length - 1, s + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                abrir(resultados[sel]);
              } else if (e.key === 'Escape') fechar();
            }}
            placeholder={buscarLotericas ? 'Ir para uma tela ou buscar lotérica (nome, cidade, código)…' : 'Ir para uma tela…'}
            className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-zinc-400"
            aria-controls="paleta-resultados"
            aria-activedescendant={resultados[sel] ? `paleta-${sel}` : undefined}
          />
          <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 text-[10.5px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800">Esc</kbd>
        </div>
        <ul id="paleta-resultados" role="listbox" className="max-h-[52vh] overflow-y-auto p-1.5">
          {resultados.length ? (
            resultados.map((r, i) => (
              <li
                key={`${r.tipo}${r.href}`}
                id={`paleta-${i}`}
                role="option"
                aria-selected={i === sel}
                onMouseEnter={() => setSel(i)}
                onClick={() => abrir(r)}
                className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm ${i === sel ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
              >
                <span className={`inline-flex size-6 shrink-0 items-center justify-center rounded ${r.tipo === 'loterica' ? 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                  {r.tipo === 'tela' ? <IconeMenu nome={r.icone} className="size-3.5" /> : <Icone nome="radar" className="size-3.5" />}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{r.titulo}</span>
                {r.tipo === 'tela' && r.bloqueada ? <Icone nome="cadeado" className="size-3.5 text-zinc-400" /> : null}
                <span className="shrink-0 text-xs text-zinc-500">{r.grupo}</span>
              </li>
            ))
          ) : (
            <li className="px-3 py-6 text-center text-sm text-zinc-500">Nada encontrado para “{q}”.</li>
          )}
        </ul>
        <div className="flex gap-4 border-t border-zinc-200 bg-zinc-50 px-4 py-2 text-[11.5px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
          <span>↑↓ escolher</span>
          <span>Enter abrir</span>
          <span>Ctrl K abre e fecha</span>
        </div>
      </div>
    </div>
  );
}
