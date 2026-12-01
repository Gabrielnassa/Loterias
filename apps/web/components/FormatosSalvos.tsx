'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const CHAVE = 'radar-formatos-simulador';
type Formato = { nome: string; q: string };

/**
 * Formatos salvos do Simulador de bolões (neste navegador): "Salvar este formato" guarda a combinação atual
 * (loteria, números, jogos, cotas…) com um nome; os salvos viram atalhos e podem ser apagados.
 */
export function FormatosSalvos({ consulta, sugestao }: { consulta: string; sugestao: string }) {
  const [lista, setLista] = useState<Formato[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as unknown;
      if (Array.isArray(v)) setLista(v.filter((x): x is Formato => typeof x?.nome === 'string' && typeof x?.q === 'string').slice(0, 30));
    } catch {
      // sem armazenamento
    }
  }, []);
  const gravar = (l: Formato[]) => {
    setLista(l);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(l));
    } catch {
      // só nesta página
    }
  };
  const salvar = () => {
    const nome = window.prompt('Nome do formato:', sugestao)?.trim();
    if (!nome) return;
    gravar([{ nome: nome.slice(0, 60), q: consulta }, ...lista.filter((f) => f.nome !== nome)].slice(0, 30));
  };
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" className="botao" onClick={salvar}>
        Salvar este formato
      </button>
      {lista.map((f) => (
        <span key={f.nome} className="selo gap-1.5 pr-1">
          <Link className="text-zinc-800 hover:underline dark:text-zinc-100" href={`/simulador?${f.q}`}>
            {f.nome}
          </Link>
          <button type="button" aria-label={`Apagar ${f.nome}`} className="rounded px-1 text-zinc-400 hover:text-rose-600" onClick={() => gravar(lista.filter((x) => x.nome !== f.nome))}>
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
