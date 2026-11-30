import '@fontsource-variable/ibm-plex-sans/wdth.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SCRIPT_MODO } from '@/lib/modo';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Radar Lotérico', template: '%s · Radar Lotérico' },
};

/** Raiz: o painel (grupo (painel)) e o site público de cada lotérica ([slug]) têm layouts próprios. */
export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* modo claro/escuro antes da 1ª pintura (sem piscar): escolha salva ou a do aparelho */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MODO }} />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
