import Link from 'next/link';

/** Faixa que avisa que tudo é simulado (no painel fica acima da barra superior; no site, no topo). */
export function FaixaDemo() {
  return (
    <div className="bg-amber-400 px-4 py-1.5 text-center text-[13px] font-semibold text-amber-950">
      Demonstração com dados simulados · lotéricas fictícias, calculado no seu navegador ·{' '}
      <Link className="underline" href="/conheca">
        conheça o Radar
      </Link>{' '}
      ·{' '}
      <a className="underline" href="https://github.com/gabrielnassa/Loterias#readme" target="_blank" rel="noopener noreferrer">
        sistema completo no README
      </a>
    </div>
  );
}
