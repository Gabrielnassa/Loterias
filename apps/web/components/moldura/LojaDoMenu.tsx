'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { lojaAtual } from '@radar/core';

const CHAVE = 'radar-loja';

/**
 * Loja atual no pé do menu lateral, num cartão (contas com várias lojas escolhem aqui): a escolha vale para o Início e
 * as telas da Minha lotérica (vira o ?loja= delas) e fica neste navegador. "Adicionar outra" leva para Equipe e
 * lojas; o selo mostra o plano da conta.
 */
export function LojaDoMenu({ lojas, adicionarHref, plano = null }: { lojas: { codigoCaixa: string; nome: string }[]; adicionarHref: string | null; plano?: string | null }) {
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

  // nas telas da loja (e no Início) sem ?loja=, aplica a loja escolhida no menu
  const daLoja = caminho === '/' || caminho.startsWith('/minha');
  useEffect(() => {
    if (!guardada || params.get('loja') || !daLoja) return;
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
    if (daLoja) router.push(comLoja(codigo));
    else router.refresh();
  };
  return (
    <div className="mx-3 mb-3 rounded-lg border border-white/[0.07] bg-white/[0.04] px-3.5 py-3 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] text-zinc-400">Lotérica atual</span>
        {plano ? <span className="rounded border border-sky-400/30 bg-sky-400/10 px-1.5 text-[10.5px] font-semibold leading-[18px] text-sky-200">{plano}</span> : null}
      </div>
      {lojas.length > 1 ? (
        <select
          value={atual ?? ''}
          onChange={(e) => trocar(e.target.value)}
          className="mt-1 w-full rounded-md border-0 bg-transparent p-0 text-[14px] font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          aria-label="Escolher a loja"
        >
          {lojas.map((l) => (
            <option key={l.codigoCaixa} value={l.codigoCaixa} className="text-zinc-900">
              {l.nome}
            </option>
          ))}
        </select>
      ) : (
        <div className="mt-1 truncate text-[14px] font-semibold text-white">{lojas[0]!.nome}</div>
      )}
      {adicionarHref ? (
        <Link href={adicionarHref} className="mt-1.5 inline-block text-[12px] text-sky-300 hover:text-sky-200">
          + Adicionar outra lotérica
        </Link>
      ) : null}
    </div>
  );
}
