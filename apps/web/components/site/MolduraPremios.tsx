import type { ReactNode } from 'react';
import type { TemaSite } from '@/lib/site';

/** Casca das páginas de prêmios do site: o nome da loja volta para o site; rodapé com o aviso legal curto. */
export function MolduraPremios({ tema, nome, inicio, local, children }: { tema: TemaSite; nome: string; inicio: string; local: string; children: ReactNode }) {
  return (
    <div className="site min-h-screen" data-tema={tema}>
      <header className="border-b" style={{ borderColor: 'var(--s-borda)' }}>
        <div className="mx-auto flex max-w-3xl flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-4">
          <a href={inicio} className="text-lg font-semibold hover:underline">
            {nome}
          </a>
          <span className="site-suave text-sm">{local}</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-10 pt-8">{children}</main>
      <footer className="site-suave mx-auto max-w-3xl space-y-1 border-t px-4 py-6 text-xs leading-relaxed" style={{ borderColor: 'var(--s-borda)' }}>
        <p>Prêmios pela lista oficial de ganhadores da CAIXA e pela conferência dos bolões da lotérica com o resultado oficial.</p>
        <p>Aposte com responsabilidade. Proibido para menores de 18 anos (Lei 13.756/2018).</p>
      </footer>
    </div>
  );
}
