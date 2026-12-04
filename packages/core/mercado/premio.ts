/**
 * Prêmio do próximo concurso (prompt mestre v2: "editável até sair o rateio oficial"). Na abertura a CAIXA ainda
 * não publicou o prêmio estimado do concurso novo: quem usa o sistema pode informar um valor, que vale só até o
 * oficial aparecer (vitrine ou resultado do concurso anterior). Oficial nunca é sobrescrito.
 */
export type OrigemPremio = 'caixa' | 'informado';

export function premioEfetivo(
  oficial: number | null | undefined,
  informado: number | null | undefined,
): { valor: number | null; origem: OrigemPremio | null; editavel: boolean; atualizado: boolean } {
  const temInformado = informado !== null && informado !== undefined && informado > 0;
  // atualizado = alguém informou à mão e depois a CAIXA publicou o oficial (a tela marca a troca)
  if (oficial !== null && oficial !== undefined && oficial > 0) return { valor: oficial, origem: 'caixa', editavel: false, atualizado: temInformado };
  if (temInformado) return { valor: informado, origem: 'informado', editavel: true, atualizado: false };
  return { valor: null, origem: null, editavel: true, atualizado: false };
}

/** "R$ 3.500.000", "3,5 milhões", "3,5 mi", "800 mil", "45000000" → número (R$). Vazio = apagar (null). */
export function lerValorPremio(texto: string | null | undefined): number | null {
  const t = (texto ?? '').toLowerCase().replace(/r\$/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const m = /^([\d.,]+)\s*(bilh(?:ão|ao|ões|oes)|bi|milh(?:ão|ao|ões|oes)|mi|mil)?$/.exec(t);
  if (!m) throw new RangeError('valor do prêmio inválido: use algo como 3.500.000 ou 3,5 milhões');
  const mult = !m[2] ? 1 : m[2].startsWith('bi') ? 1e9 : m[2] === 'mil' ? 1e3 : 1e6;
  let n = m[1]!;
  // com multiplicador, a vírgula (ou o único ponto) é decimal: "3,5 mi", "3.5 mi"
  if (mult > 1) n = n.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  else n = n.replace(/\./g, '').replace(',', '.');
  const v = Number(n) * mult;
  if (!Number.isFinite(v) || v < 1_000 || v > 5e9) throw new RangeError('valor do prêmio fora do razoável (de R$ 1.000 a R$ 5 bilhões)');
  return Math.round(v * 100) / 100;
}
