/**
 * Tamanho da letra do painel (acessibilidade): normal, grande e maior. Tudo no painel é em rem, então basta
 * mudar o tamanho da raiz (html[data-letra]). A escolha fica no navegador.
 */
export type TamanhoLetra = 'normal' | 'grande' | 'maior';
export const TAMANHOS_LETRA: readonly TamanhoLetra[] = ['normal', 'grande', 'maior'];
export const ESCALA_LETRA: Record<TamanhoLetra, number> = { normal: 1, grande: 1.125, maior: 1.25 };
export const NOME_TAMANHO_LETRA: Record<TamanhoLetra, string> = { normal: 'Letra normal', grande: 'Letra grande', maior: 'Letra maior' };

export const lerTamanhoLetra = (v: string | null | undefined): TamanhoLetra => (v === 'grande' || v === 'maior' ? v : 'normal');

/** O botão "A+" passa para o próximo tamanho e volta ao normal depois do maior. */
export function proximoTamanhoLetra(atual: TamanhoLetra): TamanhoLetra {
  return TAMANHOS_LETRA[(TAMANHOS_LETRA.indexOf(atual) + 1) % TAMANHOS_LETRA.length]!;
}

/**
 * Loja atual do menu lateral (várias lojas na conta): a da URL (?loja=) vale; senão a guardada no navegador;
 * senão a primeira. Código que não é da conta é ignorado.
 */
export function lojaAtual(codigos: readonly string[], daUrl: string | null | undefined, guardada: string | null | undefined): string | null {
  const limpa = (v: string | null | undefined) => (v ?? '').replace(/\D/g, '').replace(/^0+/, '');
  for (const c of [limpa(daUrl), limpa(guardada)]) if (c && codigos.includes(c)) return c;
  return codigos[0] ?? null;
}
