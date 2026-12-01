'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { progressoDoCurso, type ModuloCurso } from '@radar/core';

const CHAVE = 'radar-curso';

/** O curso com o progresso deste navegador: marcar a aula como vista, barra por módulo e "continuar de onde parou". */
export function CursoRadar({ curso }: { curso: readonly ModuloCurso[] }) {
  const [vistas, setVistas] = useState<string[]>([]);
  const [aberta, setAberta] = useState<string | null>(null);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as unknown;
      if (Array.isArray(v)) setVistas(v.filter((x): x is string => typeof x === 'string'));
    } catch {
      // sem armazenamento: começa do zero
    }
  }, []);
  const gravar = (v: string[]) => {
    setVistas(v);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(v));
    } catch {
      // só nesta página
    }
  };
  const p = progressoDoCurso(vistas, curso);
  const alternar = (id: string) => gravar(vistas.includes(id) ? vistas.filter((x) => x !== id) : [...vistas, id]);
  return (
    <div className="space-y-5">
      <section className="cartao flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="rotulo">Seu progresso</div>
          <div className="mt-1 text-[22px] font-semibold leading-none">
            {p.vistas} de {p.total} aulas
          </div>
          <span className="mt-3 block h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <span className="block h-full rounded-full bg-sky-600 transition-[width] dark:bg-sky-400" style={{ width: `${Math.round(p.pct * 100)}%` }} />
          </span>
        </div>
        {p.proxima ? (
          <button
            type="button"
            className="botao botao-primario"
            onClick={() => {
              const id = `${p.proxima!.modulo}/${p.proxima!.aula}`;
              setAberta(id);
              document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            {p.vistas ? 'Continuar de onde parei' : 'Começar'}
          </button>
        ) : (
          <span className="selo faixa-pag1">curso concluído</span>
        )}
      </section>
      {curso.map((m, i) => {
        const pm = p.porModulo[i]!;
        return (
          <section key={m.id} className="cartao space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">
                {i + 1}. {m.titulo}
              </h2>
              <span className="text-xs text-zinc-500">
                {pm.vistas}/{pm.total} aulas
              </span>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{m.resumo}</p>
            <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {m.aulas.map((a) => {
                const id = `${m.id}/${a.id}`;
                const vista = vistas.includes(id);
                return (
                  <li key={id} id={id} className="py-1">
                    <details open={aberta === id} onToggle={(e) => (e.currentTarget.open ? setAberta(id) : aberta === id ? setAberta(null) : null)}>
                      <summary className="flex cursor-pointer list-none items-center gap-3 py-1.5">
                        <span aria-hidden className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${vista ? 'bg-emerald-600 text-white' : 'border border-zinc-300 text-zinc-400 dark:border-zinc-600'}`}>
                          {vista ? '✓' : ''}
                        </span>
                        <span className={`flex-1 text-sm ${vista ? 'text-zinc-500' : 'font-medium'}`}>{a.titulo}</span>
                      </summary>
                      <div className="space-y-3 pb-3 pl-8">
                        <ol className="list-decimal space-y-1 pl-4 text-sm text-zinc-700 dark:text-zinc-300">
                          {a.passos.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ol>
                        <div className="flex flex-wrap items-center gap-2">
                          {a.atalho ? (
                            <Link className="botao" href={a.atalho[0]}>
                              Abrir {a.atalho[1]}
                            </Link>
                          ) : null}
                          <button type="button" className={`botao ${vista ? '' : 'botao-primario'}`} onClick={() => alternar(id)}>
                            {vista ? 'Desmarcar' : 'Marcar como vista'}
                          </button>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
