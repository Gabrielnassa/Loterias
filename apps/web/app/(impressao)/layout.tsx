/** Páginas de impressão (etiquetas): sem a casca do painel, para o papel sair com uma folha só. */
export default function LayoutImpressao({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-zinc-100 p-4 text-zinc-900 print:min-h-0 print:bg-white print:p-0">{children}</div>;
}
