import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { IconeItem } from '@/lib/navegacao';
import { IconeMenu } from '@/components/moldura/IconeMenu';
import { MarcaRadar } from '@/components/moldura/MarcaRadar';

export const metadata: Metadata = {
  title: { default: 'Entrar', template: '%s · Radar Lotérico' },
  robots: { index: false, follow: false },
};

const PONTOS: [IconeItem, string, string][] = [
  ['mira', 'Sua página na vitrine', 'Em que posição cada bolão entrou na cidade, no estado e no Brasil, abertura por abertura.'],
  ['carteira', 'O dinheiro de cada bolão', 'Tarifa, sobra e comissão, internet e balcão, dia a dia e por concurso.'],
  ['imagem', 'Pronto para postar', 'Artes e vídeo do resultado com a marca da sua lotérica, logo depois do sorteio.'],
  ['sino', 'Aviso na hora certa', 'Venda, bolão para zerar e prêmio chegam no celular, sem ficar olhando a vitrine.'],
];

/** Telas de acesso (entrar, cadastro, convite): sem o menu do painel; no computador, a faixa petróleo à esquerda. */
export default function LayoutAcesso({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-zinc-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] dark:bg-zinc-950">
      <aside data-modo="escuro" className="cromo cabecalho-pagina relative hidden overflow-hidden text-zinc-200 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -bottom-40 -right-40 size-[640px] text-white">
          <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeOpacity="0.05" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="140" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="90" fill="none" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="40" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1.5" />
          <path d="M200 200 L318 82" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1.5" />
          <circle cx="264" cy="136" r="5" fill="#e8b44c" fillOpacity="0.7" />
        </svg>
        <Link href="/" className="relative inline-flex w-fit text-white">
          <MarcaRadar tamanho={32} />
        </Link>
        <div className="relative max-w-[30rem] space-y-8">
          <div className="space-y-3">
            <h2 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.015em] text-white">A abertura dos bolões, lida segundo a segundo.</h2>
            <p className="text-[15px] leading-relaxed text-zinc-300">Para a lotérica que vende no Marketplace: veja onde seus bolões entraram, quanto venderam e o que fazer na próxima abertura.</p>
          </div>
          <ul className="space-y-4">
            {PONTOS.map(([icone, titulo, texto]) => (
              <li key={titulo} className="flex gap-3.5">
                <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-sky-300">
                  <IconeMenu nome={icone} className="size-5" />
                </span>
                <span className="text-[14px] leading-snug">
                  <strong className="block font-semibold text-white">{titulo}</strong>
                  <span className="text-zinc-300">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[12px] text-zinc-400">Leitura da vitrine pública de bolões; números de outras lotéricas são estimativas.</p>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="px-6 py-5 lg:hidden">
          <Link href="/" className="inline-flex text-zinc-900 dark:text-zinc-100">
            <MarcaRadar />
          </Link>
        </header>
        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-6 px-4 py-10">{children}</main>
        <footer className="px-6 py-5 text-center text-[12px] text-zinc-500 lg:hidden">Radar Lotérico · leitura da vitrine pública de bolões; números de terceiros são estimativas.</footer>
      </div>
    </div>
  );
}
