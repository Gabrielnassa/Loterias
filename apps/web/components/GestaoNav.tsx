import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ContextoSessao } from '@/lib/contas/sessao';
import { CabecalhoPagina } from './moldura/CabecalhoPagina';

const ABAS: [string, string, string][] = [
  ['/gestao/caixas', 'Caixas e cofre', 'gestao-caixa'],
  ['/gestao/fiados', 'Fiados', 'gestao-fiados'],
  ['/gestao', 'Fluxo e despesas', 'gestao-financeiro'],
  ['/gestao/dre', 'DRE', 'gestao-financeiro'],
];

/** Cabeçalho comum da Gestão da loja: abas liberadas e o seletor de loja (com "todas" quando consolida). */
export function GestaoTopo({ ctx, atual, titulo, subtitulo, loja, todas = false, seletor = true, extra }: { ctx: ContextoSessao; atual: string; titulo: string; subtitulo?: string; loja?: string | null; todas?: boolean; seletor?: boolean; extra?: ReactNode }) {
  return (
    <div className="space-y-3">
      <CabecalhoPagina
        titulo={titulo}
        grupo="Loja física"
        acoes={
          seletor && (ctx.lojas.length > 1 || todas) ? (
        <div className="flex flex-wrap items-end gap-3">
          {seletor && (ctx.lojas.length > 1 || todas) ? (
            <form method="get" className="flex items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="rotulo">Lotérica</span>
                <select name="loja" defaultValue={loja ?? ''} className="campo">
                  {todas ? <option value="">Todas (consolidado)</option> : null}
                  {ctx.lojas.map((l) => (
                    <option key={l.codigo} value={l.codigo}>
                      {l.nome}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="botao">
                Ver
              </button>
            </form>
          ) : null}
          {extra}
        </div>
          ) : extra ? (
            <>{extra}</>
          ) : undefined
        }
      >
        {subtitulo}
      </CabecalhoPagina>
      <nav className="flex flex-wrap gap-1 border-b border-zinc-200 dark:border-zinc-800" aria-label="Gestão da loja">
        {ABAS.filter(([, , tela]) => ctx.telas.includes(tela)).map(([href, nome]) => (
          <Link
            key={href}
            href={href}
            aria-current={href === atual ? 'page' : undefined}
            className={`-mb-px border-b-2 px-3 py-1.5 text-sm ${href === atual ? 'border-sky-500 font-medium text-sky-700 dark:text-sky-300' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'}`}
          >
            {nome}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function SemGestao() {
  return (
    <div className="cartao space-y-2 text-sm">
      <h1 className="text-lg font-semibold">Gestão da loja</h1>
      <p>A gestão da loja física (caixas, fiados, fluxo de caixa e DRE) precisa das contas ligadas (DATABASE_URL, ou RADAR_AUTH=memoria para testar).</p>
    </div>
  );
}
