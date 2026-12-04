import { MODALIDADES, type ModalidadeSlug } from '@radar/core';
import { textoSobreCor } from '@/lib/cor';

/** Sigla própria de cada loteria (o ladrilho é nosso; nada do logotipo oficial). */
export const SIGLA_LOTERIA: Record<ModalidadeSlug, string> = {
  'mega-sena': 'MS',
  lotofacil: 'LF',
  quina: 'QN',
  lotomania: 'LM',
  'dupla-sena': 'DP',
  timemania: 'TM',
  'dia-de-sorte': 'DS',
  'super-sete': 'S7',
  'mais-milionaria': '+M',
  loteca: 'LC',
};

/** Ladrilho na cor da loteria com a sigla (texto branco ou tinta pelo contraste). */
export function MarcaLoteria({ modalidade, tamanho = 32, className = '' }: { modalidade: ModalidadeSlug | string; tamanho?: number; className?: string }) {
  const m = MODALIDADES[modalidade as ModalidadeSlug];
  const cor = m?.cor ?? '#5f7782';
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 select-none items-center justify-center font-semibold tracking-[-0.02em] ${className}`}
      style={{ width: tamanho, height: tamanho, borderRadius: Math.round(tamanho * 0.28), background: cor, color: textoSobreCor(cor), fontSize: Math.round(tamanho * 0.38) }}
    >
      {SIGLA_LOTERIA[modalidade as ModalidadeSlug] ?? '?'}
    </span>
  );
}

/** Barra fina de progresso na cor da loteria (fundo neutro). `fracao` de 0 a 1. */
export function BarraLoteria({ modalidade, fracao, className = '' }: { modalidade: ModalidadeSlug | string; fracao: number; className?: string }) {
  const cor = MODALIDADES[modalidade as ModalidadeSlug]?.cor ?? '#16586b';
  const p = Math.max(0, Math.min(1, Number.isFinite(fracao) ? fracao : 0));
  return (
    <span aria-hidden className={`block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700/70 ${className}`}>
      <span className="block h-full rounded-full" style={{ width: `${(p * 100).toFixed(1)}%`, background: cor }} />
    </span>
  );
}
