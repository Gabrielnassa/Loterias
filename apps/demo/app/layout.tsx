import '@fontsource-variable/ibm-plex-sans/wdth.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SCRIPT_MODO } from '@/lib/modo';
import { Interceptador } from '@demo/Interceptador';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Radar Lotérico · demonstração', template: '%s · Radar Lotérico (demonstração)' },
  description: 'Demonstração navegável do Radar Lotérico com dados simulados: Raio-X de Abertura, Mercado, Sugestões, site da lotérica e ferramentas.',
  robots: { index: false, follow: false },
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/manifest.webmanifest`,
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/icones/icone-192.png`, apple: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/icones/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: 'Radar', statusBarStyle: 'black-translucent' },
};

export const viewport = { themeColor: '#f8f8f6' };

/** Raiz da demonstração (o painel e o site de exemplo têm a faixa de aviso nos seus layouts). */
export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MODO }} />
      </head>
      <body className="min-h-screen">
        {children}
        <Interceptador />
      </body>
    </html>
  );
}
