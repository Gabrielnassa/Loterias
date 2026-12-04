'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { lojaAtual } from '@radar/core';

const CHAVE = 'radar-loja';

/**
 * Loja atual no menu lateral (contas com várias lojas): a escolha vale para as telas da Minha lotérica
 * (vira o ?loja= delas) e fica neste navegador. "Adicionar outra" leva para Equipe e lojas.
 */
export function LojaDoMenu({ lojas, adicionarHref }: { lojas: { codigoCaixa: string; nome: string }[]; adicionarHref: string | null }) {
  const caminho = usePathname() || '/';
  const params = useSearchParams();
  const router = useRouter();
  const [guardada, setGuardada] = useState<string | null>(null);
  const codigos = lojas.map((l) => l.codigoCaixa);
  const atual = lojaAtual(codigos, params.get('loja'), guardada);

  // relê quando as lojas chegam (na demonstração a conta é montada no navegador depois do 1º desenho)
  const chaveLojas = codigos.join(',');
  useEffect(() => {
    try {
      setGuardada(localStorage.getItem(CHAVE));
    } catch {
      // sem armazenamento: vale a URL
    }
  }, [chaveLojas]);

  /** O endereço atual com outra loja, sem perder os outros filtros (?visao=, período...). */
  const comLoja = (codigo: string) => {
    const q = new URLSearchParams(params.toString());
    q.set('loja', codigo);
    return `${caminho}?${q.toString()}`;
  };

  // nas telas da loja sem ?loja=, aplica a loja escolhida no menu
  useEffect(() => {
    if (!guardada || params.get('loja') || !caminho.startsWith('/minha')) return;
    const escolhida = lojaAtual(codigos, null, guardada);
    if (escolhida && escolhida !== codigos[0]) router.replace(comLoja(escolhida));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardada, caminho, chaveLojas]);

  if (!lojas.length) return null;
  const trocar = (codigo: string) => {
    try {
      localStorage.setItem(CHAVE, codigo);
    } catch {
      // só nesta navegação
    }
    setGuardada(codigo);
    if (caminho.startsWith('/minha')) router.push(comLoja(codigo));
    else router.refresh();
  };
  return (
    <div className="mx-2.5 mb-3 rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-[13px] shadow-painel dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-[11.5px] text-zinc-500">Loja atual</div>
      {lojas.length > 1 ? (
        <select
          value={atual ?? ''}
          onChange={(e) => trocar(e.target.value)}
          className="mt-0.5 w-full rounded-md border-0 bg-transparent p-0 font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:text-zinc-100"
          aria-label="Escolher a loja"
        >
          {lojas.map((l) => (
            <option key={l.codigoCaixa} value={l.codigoCaixa}>
              {l.nome}
            </option>
          ))}
        </select>
      ) : (
        <div className="mt-0.5 truncate font-medium text-zinc-900 dark:text-zinc-100">{lojas[0]!.nome}</div>
      )}
      {adicionarHref ? (
        <Link href={adicionarHref} className="mt-1.5 block border-t border-zinc-100 pt-1.5 text-[12px] text-zinc-500 hover:text-sky-700 dark:border-zinc-800 dark:hover:text-sky-300">
          + adicionar outra lotérica
        </Link>
      ) : null}
    </div>
  );
}
