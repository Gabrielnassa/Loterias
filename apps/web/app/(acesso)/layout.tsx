import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MarcaRadar } from '@/components/moldura/MarcaRadar';

export const metadata: Metadata = {
  title: { default: 'Entrar', template: '%s · Radar Lotérico' },
  robots: { index: false, follow: false },
};

/** Telas de acesso (entrar, cadastro, convite): sem o menu do painel. */
export default function LayoutAcesso({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="px-6 py-5">
        <Link href="/" className="inline-flex text-zinc-900 dark:text-zinc-100">
          <MarcaRadar />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-6 px-4 pb-16">{children}</main>
      <footer className="px-6 py-5 text-center text-[12px] text-zinc-500">Radar Lotérico · leitura da vitrine pública de bolões; números de terceiros são estimativas.</footer>
    </div>
  );
}
