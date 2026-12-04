'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { progressoDoCurso, type ModuloCurso } from '@radar/core';

const CHAVE = 'radar-curso';

/** Cor de cada módulo (ladrilho do número e barra do topo). */
const TOM_MODULO: [string, string][] = [
  ['bg-sky-600', 'bg-sky-600 dark:bg-sky-400'],
  ['bg-emerald-600', 'bg-emerald-500'],
  ['bg-amber-500', 'bg-amber-500'],
  ['bg-violet-600', 'bg-violet-500'],
  ['bg-rose-500', 'bg-rose-500'],
];

/** Anel com a porcentagem do curso. */
function AnelProgresso({ pct }: { pct: number }) {
  const r = 30;
  const volta = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid size-[76px] shrink-0 place-items-center">
      <svg viewBox="0 0 76 76" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="38" cy="38" r={r} fill="none" strokeWidth="7" className="stroke-zinc-200 dark:stroke-zinc-800" />
        <circle cx="38" cy="38" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-emerald-500 transition-[stroke-dashoffset]" strokeDasharray={volta} strokeDashoffset={volta * (1 - pct)} />
      </svg>
      <span className="tabular text-[17px] font-semibold">{Math.round(pct * 100)}%</span>
    </span>
  );
}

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
      <section className="cartao grid items-center gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <AnelProgresso pct={p.pct} />
        <div className="min-w-0 space-y-3">
          <div>
            <div className="text-[13px] text-zinc-500">Seu progresso</div>
            <div className="text-[22px] font-semibold leading-tight">
              {p.vistas} de {p.total} aulas
            </div>
          </div>
          <ul className="grid grid-cols-5 gap-2" aria-label="Progresso por módulo">
            {curso.map((m, i) => {
              const pm = p.porModulo[i]!;
              return (
                <li key={m.id} title={`${m.titulo}: ${pm.vistas}/${pm.total}`} className="min-w-0">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <span className={`block h-full rounded-full ${TOM_MODULO[i % TOM_MODULO.length]![1]}`} style={{ width: `${pm.total ? Math.round((pm.vistas / pm.total) * 100) : 0}%` }} />
                  </span>
                  <span className="mt-1 block truncate text-[11.5px] text-zinc-500">{m.titulo}</span>
                </li>
              );
            })}
          </ul>
        </div>
        {p.proxima ? (
          <button
            type="button"
            className="botao botao-primario justify-self-start md:justify-self-end"
            onClick={() => {
              const id = `${p.proxima!.modulo}/${p.proxima!.aula}`;
              setAberta(id);
              document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            {p.vistas ? 'Continuar de onde parei' : 'Começar o curso'}
          </button>
        ) : (
          <span className="selo faixa-pag1 justify-self-start md:justify-self-end">curso concluído</span>
        )}
      </section>
      {curso.map((m, i) => {
        const pm = p.porModulo[i]!;
        return (
          <section key={m.id} className="cartao space-y-3">
            <div className="flex items-start gap-3">
              <span aria-hidden className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-[15px] font-semibold text-white ${TOM_MODULO[i % TOM_MODULO.length]![0]}`}>
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h2 className="text-[16px] font-semibold">{m.titulo}</h2>
                  <span className="text-[12.5px] text-zinc-500">
                    {pm.vistas === pm.total ? 'concluído' : `${pm.vistas} de ${pm.total} aulas`}
                  </span>
                </div>
                <p className="text-[13.5px] text-zinc-600 dark:text-zinc-400">{m.resumo}</p>
              </div>
            </div>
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
