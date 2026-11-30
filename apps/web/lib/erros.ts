/**
 * Erro do banco causado por dado mal formado vindo do pedido (id que não é UUID, número ou data fora do tipo,
 * check ou not null violados): a rota responde 400 "dados inválidos", não 500.
 */
const CODIGOS_DE_ENTRADA = new Set(['22P02', '22007', '22008', '22003', '22001', '23514', '23502']);

export function ehErroDeEntrada(e: unknown): boolean {
  const c = (e as { code?: unknown } | null)?.code;
  return typeof c === 'string' && CODIGOS_DE_ENTRADA.has(c);
}

export const respostaEntradaInvalida = () => Response.json({ erro: 'dados inválidos' }, { status: 400 });
