import type { IconeGrupo } from '@/lib/navegacao';

/** Ícones de traço do menu (desenhados para o Radar; 24x24, currentColor). */
const CAMINHOS: Record<IconeGrupo | 'busca' | 'menu' | 'fechar' | 'sino' | 'sol' | 'lua' | 'seta' | 'cadeado' | 'sair', string[]> = {
  painel: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z'],
  loja: ['M4 9l1.5-5h13L20 9', 'M4 9h16v2a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 11z', 'M5.5 13v7h13v-7', 'M10 20v-4h4v4'],
  radar: ['M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M12 12l5.6-5.6', 'M16.5 15.5h.01'],
  mercado: ['M4 19h16', 'M6 16V11', 'M10 16V7', 'M14 16v-4', 'M18 16V5'],
  ferramentas: ['M14.5 6.5a3.5 3.5 0 0 0-4.6 4.6L4 17l3 3 5.9-5.9a3.5 3.5 0 0 0 4.6-4.6l-2.2 2.2-2.6-.4-.4-2.6z'],
  caixa: ['M4 10h16v10H4z', 'M7 10V5h10v5', 'M9 7h6', 'M8 14h2', 'M12 14h4', 'M8 17h8'],
  conta: ['M12 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M5 20a7 7 0 0 1 14 0'],
  busca: ['M11 11m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0', 'M16 16l4 4'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h10'],
  fechar: ['M6 6l12 12', 'M18 6L6 18'],
  sino: ['M6 9a6 6 0 1 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9', 'M10.3 20.5a1.9 1.9 0 0 0 3.4 0'],
  sol: ['M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M12 2.5v2', 'M12 19.5v2', 'M4.6 4.6l1.4 1.4', 'M18 18l1.4 1.4', 'M2.5 12h2', 'M19.5 12h2', 'M4.6 19.4L6 18', 'M18 6l1.4-1.4'],
  lua: ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  seta: ['M9 6l6 6-6 6'],
  cadeado: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  sair: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
};

export type NomeIcone = keyof typeof CAMINHOS;

export function Icone({ nome, className = 'size-4' }: { nome: NomeIcone; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {CAMINHOS[nome].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
